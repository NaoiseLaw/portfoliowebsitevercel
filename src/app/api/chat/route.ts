import { NextResponse, NextRequest } from "next/server";
import { createRateLimiter } from "@/lib/api/rate-limit";
import { clientIp, isCrossOrigin, readLimitedText } from "@/lib/api/request-guards";
import { buildUserTurn, loadSystemPrompt } from "@/lib/chat/prompt";
import { MAX_BODY_BYTES, parseChatRequest } from "@/lib/chat/request";
import { askClaude, loadClaudeSettings, type AskResult } from "@/lib/claude";

// Longer than the model call's own timeout, so that fails first and is handled.
export const maxDuration = 45;

const limiter = createRateLimiter({ capacity: 10, windowMs: 60_000 });

const SUGGESTIONS = [
  "What did you do before hyperexponential?",
  "Tell me about Alexander",
  "What did you win at LSE?",
];

const REFUSAL_REPLY = "I can't help with that here. For anything else, contact Naoise through LinkedIn.";
const EMPTY_REPLY = "I couldn't answer that one. Try asking it more simply, or contact Naoise through LinkedIn.";

function fail(status: number, code: string, error: string, headers?: Record<string, string>) {
  return NextResponse.json({ error, code }, { status, headers });
}

const unavailable = () => fail(503, "AI_SERVICE_ERROR", "AI service temporarily unavailable");

function reply(result: AskResult, sessionId: string | null) {
  if (result.status === "visitor-limit") {
    return fail(429, "DAILY_LIMIT_EXCEEDED", "Daily question limit reached. Try again tomorrow.");
  }
  if (result.status === "budget-exhausted") {
    return fail(503, "BUDGET_EXHAUSTED", "Chat is paused until next month");
  }
  if (result.status === "failed") return unavailable();

  const text = result.status === "ok" ? result.text : result.status === "refused" ? REFUSAL_REPLY : EMPTY_REPLY;
  return NextResponse.json({
    response: text,
    sessionId,
    timestamp: new Date().toISOString(),
    suggestions: SUGGESTIONS,
  });
}

export async function POST(req: NextRequest) {
  try {
    // Off unless the server says otherwise, so hiding the widget is not the only guard.
    if (process.env.CHAT_ENABLED !== "true") {
      return fail(503, "CHAT_DISABLED", "Chat is switched off");
    }
    if (isCrossOrigin(req.headers)) {
      return fail(403, "FORBIDDEN_ORIGIN", "Requests from other sites are not allowed");
    }

    const ip = clientIp(req.headers);
    const rate = limiter.check(ip);
    if (!rate.allowed) {
      return fail(429, "RATE_LIMIT_EXCEEDED", "Too many requests, please try again later.", {
        "Retry-After": String(rate.retryAfterSeconds),
      });
    }

    if (!req.headers.get("content-type")?.startsWith("application/json")) {
      return fail(415, "UNSUPPORTED_MEDIA_TYPE", "Send application/json");
    }
    const raw = await readLimitedText(req, MAX_BODY_BYTES);
    if (raw === null) return fail(413, "BODY_TOO_LARGE", "Request is too large");

    const parsed = parseChatRequest(raw);
    if (!parsed.ok) return fail(400, parsed.code, parsed.error);
    const { message, sessionId, priorQuestions } = parsed.value;

    const settings = loadClaudeSettings(process.env);
    const system = await loadSystemPrompt();
    if (!settings.ok || !system) {
      const missing = [...(settings.ok ? [] : settings.missing), ...(system ? [] : ["grounding file"])];
      console.error("Chat is enabled but not configured:", missing.join(", "));
      return unavailable();
    }

    const question = buildUserTurn(message, priorQuestions);
    return reply(await askClaude(settings.value, { visitorIp: ip, system, question }), sessionId);
  } catch (error) {
    console.error("Chat API error:", error instanceof Error ? error.name : "unknown");
    return unavailable();
  }
}
