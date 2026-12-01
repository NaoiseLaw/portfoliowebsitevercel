// Server settings shared by every feature that calls Claude. Only the API key is
// required. The hard spending cap is the monthly limit set in the Claude Console.
import { DEFAULT_MODEL_ID, findModel, type ClaudeModel } from "./models";
import { createUpstashStore, type CounterStore } from "./spend";

const DEFAULT_DAILY_LIMIT_PER_IP = 20;

// An optional second cap inside the app, counted in a shared store.
export type SpendGuard = { budgetMicroDollars: number; store: CounterStore; storeSecret: string };

export type ClaudeSettings = {
  model: ClaudeModel;
  apiKey: string;
  dailyLimitPerIp: number;
  spendGuard: SpendGuard | null;
};

export type LoadedSettings = { ok: true; value: ClaudeSettings } | { ok: false; missing: string[] };

type Env = Record<string, string | undefined>;

type LoadedGuard = { ok: true; value: SpendGuard | null } | { ok: false; missing: string[] };

const positive = (raw: string | undefined): number | undefined => {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

// All three settings turn the guard on and none leaves it off. Anything in
// between is a mistake, so it fails: a budget that is set must be enforced.
function loadSpendGuard(env: Env): LoadedGuard {
  const rawBudget = env.CHAT_MONTHLY_BUDGET_USD;
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!rawBudget && !url && !token) return { ok: true, value: null };

  const budget = positive(rawBudget);
  if (budget && url && token) {
    return {
      ok: true,
      value: {
        budgetMicroDollars: Math.floor(budget * 1_000_000),
        store: createUpstashStore(url, token),
        storeSecret: token,
      },
    };
  }

  const required = {
    CHAT_MONTHLY_BUDGET_USD: budget,
    UPSTASH_REDIS_REST_URL: url,
    UPSTASH_REDIS_REST_TOKEN: token,
  };
  return { ok: false, missing: Object.entries(required).filter(([, v]) => !v).map(([name]) => name) };
}

export function loadClaudeSettings(env: Env): LoadedSettings {
  // Unset means the default. A model that is not on the list is an error.
  const model = findModel(env.CHAT_MODEL || DEFAULT_MODEL_ID);
  const apiKey = env.ANTHROPIC_API_KEY;
  const guard = loadSpendGuard(env);

  if (model && apiKey && guard.ok) {
    return {
      ok: true,
      value: {
        model,
        apiKey,
        dailyLimitPerIp: positive(env.CHAT_DAILY_LIMIT_PER_IP) ?? DEFAULT_DAILY_LIMIT_PER_IP,
        spendGuard: guard.value,
      },
    };
  }

  const missing = [
    ...(model ? [] : ["CHAT_MODEL"]),
    ...(apiKey ? [] : ["ANTHROPIC_API_KEY"]),
    ...(guard.ok ? [] : guard.missing),
  ];
  return { ok: false, missing };
}
