// The one way to ask Claude from a public route: per-visitor daily limit, then
// the call. When the optional spend guard is set up, the visitor count is shared
// between server instances and spend is held to a monthly budget as well.
import { createRateLimiter } from "@/lib/api/rate-limit";
import { callModel, describeError, wasNotBilled, type ModelAnswer, type ModelCall } from "./client";
import { worstCaseCost } from "./models";
import type { ClaudeSettings, SpendGuard } from "./settings";
import { countVisitorToday, reserveSpend, type Reservation } from "./spend";

const DAY_MS = 24 * 60 * 60 * 1000;

export type AskRequest = {
  visitorIp: string;
  // Instructions and facts. Keep identical between visitors so it can be cached.
  system: string;
  // The visitor's turn. The caller bounds its length before passing it in.
  question: string;
};

export type AskResult =
  | { status: "ok"; text: string }
  | { status: "refused" | "empty" | "visitor-limit" | "budget-exhausted" | "failed" };

// Used without the guard. Held in memory, so each server instance counts alone.
const localLimiters = new Map<number, ReturnType<typeof createRateLimiter>>();

function localLimiter(capacity: number) {
  const limiter = localLimiters.get(capacity) ?? createRateLimiter({ capacity, windowMs: DAY_MS });
  localLimiters.set(capacity, limiter);
  return limiter;
}

async function visitorAllowed({ dailyLimitPerIp, spendGuard }: ClaudeSettings, ip: string) {
  if (!spendGuard) return localLimiter(dailyLimitPerIp).check(ip).allowed;
  const asked = await countVisitorToday(spendGuard.store, { ip, secret: spendGuard.storeSecret });
  return asked <= dailyLimitPerIp;
}

// A failure to update the counter leaves the higher reserved figure in place.
async function settleQuietly(reservation: Reservation, cost: number) {
  try {
    await reservation.settle(cost);
  } catch (error) {
    console.error("Claude spend counter not updated:", describeError(error));
  }
}

// Reserves the worst case, calls, then records the real cost. Returns null when
// the request could take the month over its budget.
async function callWithinBudget(guard: SpendGuard, call: ModelCall): Promise<ModelAnswer | null> {
  const reservation = await reserveSpend(guard.store, {
    amount: worstCaseCost(call.model, call.system + call.question),
    budget: guard.budgetMicroDollars,
  });
  if (!reservation) return null;

  let answer: ModelAnswer;
  try {
    answer = await callModel(call);
  } catch (error) {
    if (wasNotBilled(error)) await settleQuietly(reservation, 0);
    throw error;
  }
  await settleQuietly(reservation, answer.costMicroDollars);
  return answer;
}

async function limitedAsk(settings: ClaudeSettings, request: AskRequest): Promise<AskResult> {
  const { model, apiKey, spendGuard } = settings;
  const { visitorIp, system, question } = request;
  if (!(await visitorAllowed(settings, visitorIp))) return { status: "visitor-limit" };

  const call = { apiKey, model, system, question };
  const answer = spendGuard ? await callWithinBudget(spendGuard, call) : await callModel(call);
  if (!answer) return { status: "budget-exhausted" };

  if (answer.refused) return { status: "refused" };
  return answer.text ? { status: "ok", text: answer.text } : { status: "empty" };
}

// Never throws. Any failure, including a console spend limit or an unreachable
// counter, is "failed".
export async function askClaude(settings: ClaudeSettings, request: AskRequest): Promise<AskResult> {
  try {
    return await limitedAsk(settings, request);
  } catch (error) {
    // Class and status only: upstream messages can echo visitor input.
    console.error("Claude call failed:", describeError(error));
    return { status: "failed" };
  }
}
