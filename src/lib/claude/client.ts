// One call to the Claude API. Features use askClaude (ask.ts), which applies the
// limits first, and do not call this directly.
import Anthropic from "@anthropic-ai/sdk";
import { MAX_OUTPUT_TOKENS, responseCost, type ClaudeModel } from "./models";

const TIMEOUT_MS = 30_000;

export type ModelAnswer = { refused: boolean; text: string; costMicroDollars: number };

export type ModelCall = { apiKey: string; model: ClaudeModel; system: string; question: string };

export async function callModel({ apiKey, model, system, question }: ModelCall): Promise<ModelAnswer> {
  // No automatic retries: each attempt could be billed, and only one is reserved.
  // authToken null stops the SDK picking up some other credential from the host.
  const client = new Anthropic({ apiKey, authToken: null, maxRetries: 0, timeout: TIMEOUT_MS });

  const response = await client.beta.messages.create({
    model: model.id,
    max_tokens: MAX_OUTPUT_TOKENS,
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: question }],
    // On a safety refusal the API re-runs the request on another model.
    ...(model.serverFallback
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
  });

  const costMicroDollars = responseCost(model, response);
  // Check the stop reason first: refused output must not be shown.
  if (response.stop_reason === "refusal") return { refused: true, text: "", costMicroDollars };

  const text = response.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
  return { refused: false, text, costMicroDollars };
}

// An HTTP error response is not billed. A timeout or dropped connection might be.
export const wasNotBilled = (error: unknown): boolean =>
  error instanceof Anthropic.APIError && typeof error.status === "number";

export const describeError = (error: unknown): string =>
  error instanceof Anthropic.APIError
    ? `${error.constructor.name} ${error.status ?? "no status"}`
    : error instanceof Error
      ? error.name
      : "unknown";
