// Validation for the public chat endpoint. Everything here comes from an
// untrusted client, and every character forwarded to the model costs money.

export const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGE_CHARS = 500;
const MAX_PRIOR_QUESTIONS = 3;
const MAX_SESSION_ID_CHARS = 64;

export type ChatRequest = {
  message: string;
  sessionId: string | null;
  priorQuestions: string[];
};

export type ParsedChatRequest =
  | { ok: true; value: ChatRequest }
  | { ok: false; code: string; error: string };

type HistoryEntry = { role: "user" | "ai" | "assistant"; content: string };

const reject = (code: string, error: string): ParsedChatRequest => ({ ok: false, code, error });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isHistoryEntry = (entry: unknown): entry is HistoryEntry =>
  isRecord(entry) &&
  typeof entry.content === "string" &&
  (entry.role === "user" || entry.role === "ai" || entry.role === "assistant");

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

export function parseChatRequest(raw: string): ParsedChatRequest {
  const body = parseJson(raw);
  if (!isRecord(body)) return reject("INVALID_JSON", "Invalid JSON format");

  const { message, sessionId, history = [] } = body;
  if (typeof message !== "string" || message.trim().length === 0) {
    return reject("INVALID_MESSAGE", "Message is required");
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return reject("MESSAGE_TOO_LONG", `Message too long (max ${MAX_MESSAGE_CHARS} characters)`);
  }
  if (!Array.isArray(history) || !history.every(isHistoryEntry)) {
    return reject("INVALID_HISTORY", "History contains an invalid entry");
  }

  return {
    ok: true,
    value: {
      message,
      sessionId:
        typeof sessionId === "string" && sessionId.length <= MAX_SESSION_ID_CHARS ? sessionId : null,
      // Only the visitor's own questions are kept. The client could invent the
      // model's earlier answers, so those are never sent back to it.
      priorQuestions: history
        .filter((entry) => entry.role === "user")
        .slice(-MAX_PRIOR_QUESTIONS)
        .map((entry) => entry.content.slice(0, MAX_MESSAGE_CHARS)),
    },
  };
}
