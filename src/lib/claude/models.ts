// The models the site may run on, with their list prices (Anthropic first-party
// API, checked 1 December 2026). Dollars per million tokens, which is the same
// number as millionths of a dollar per token.

type Prices = { input: number; output: number; cacheWrite: number; cacheRead: number };

export type ClaudeModel = { id: string; prices: Prices; serverFallback: boolean };

export const DEFAULT_MODEL_ID = "claude-haiku-5-5";

const MODELS: readonly ClaudeModel[] = [
  {
    id: DEFAULT_MODEL_ID,
    prices: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
    // Haiku 5.5 has no server-side refusal fallback.
    serverFallback: false,
  },
  {
    id: "claude-sonnet-5-5",
    prices: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
    serverFallback: true,
  },
];

// A refused Sonnet request may be re-run on another model, which can cost more.
// Any model not in the table is priced at this rate so spend is never undercounted.
const FALLBACK_PRICES: Prices = { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 };

export const MAX_OUTPUT_TOKENS = 1024;

export const findModel = (id: string | undefined): ClaudeModel | undefined =>
  MODELS.find((model) => model.id === id);

const pricesFor = (id: string | null | undefined, requested: ClaudeModel): Prices =>
  !id || id === requested.id ? requested.prices : (findModel(id)?.prices ?? FALLBACK_PRICES);

export type TokenUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

type Attempt = TokenUsage & { model?: string | null };

const attemptCost = (usage: TokenUsage, prices: Prices): number =>
  usage.input_tokens * prices.input +
  usage.output_tokens * prices.output +
  (usage.cache_creation_input_tokens ?? 0) * prices.cacheWrite +
  (usage.cache_read_input_tokens ?? 0) * prices.cacheRead;

// Cost of one response in millionths of a dollar. When the API reports several
// attempts (a fallback ran), each is billed, so each is counted.
export function responseCost(
  requested: ClaudeModel,
  response: { model: string; usage: TokenUsage & { iterations?: readonly unknown[] | null } },
): number {
  const attempts = (response.usage.iterations ?? []) as readonly Attempt[];
  const total = attempts.length
    ? attempts.reduce((sum, a) => sum + attemptCost(a, pricesFor(a.model, requested)), 0)
    : attemptCost(response.usage, pricesFor(response.model, requested));
  return Math.ceil(total);
}

// Upper estimate of one request, reserved before calling the API. Assumes two
// bytes a token (English runs nearer four) and a full-length answer.
export function worstCaseCost(model: ClaudeModel, promptText: string): number {
  const prices = model.serverFallback ? FALLBACK_PRICES : model.prices;
  const inputTokens = Math.ceil(new TextEncoder().encode(promptText).byteLength / 2);
  return Math.ceil(inputTokens * prices.cacheWrite + MAX_OUTPUT_TOKENS * prices.output);
}
