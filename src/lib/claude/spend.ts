// Monthly spend guard and per-visitor daily limit, counted in a shared store
// (Upstash Redis over REST) so every serverless instance sees the same totals.
// It is a second line of defence: the hard cap is the one set in the Claude
// Console. Any store failure throws, and the route then refuses to answer.
import { createHmac } from "node:crypto";

const MONTH_TTL_SECONDS = 62 * 24 * 60 * 60;
const DAY_TTL_SECONDS = 2 * 24 * 60 * 60;
const STORE_TIMEOUT_MS = 3_000;

export type CounterStore = {
  incrementBy: (key: string, amount: number, ttlSeconds: number) => Promise<number>;
};

export function createUpstashStore(url: string, token: string): CounterStore {
  return {
    async incrementBy(key, amount, ttlSeconds) {
      const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["INCRBY", key, String(amount)],
          ["EXPIRE", key, String(ttlSeconds)],
        ]),
        cache: "no-store",
        signal: AbortSignal.timeout(STORE_TIMEOUT_MS),
      });
      const results: Array<{ result?: unknown }> | null = res.ok ? await res.json() : null;
      const total = results?.[0]?.result;
      if (typeof total !== "number") throw new Error(`Counter store failed with status ${res.status}`);
      return total;
    },
  };
}

// One budget for every feature that calls Claude.
const spendKey = (now: Date) => `claude:spend:${now.toISOString().slice(0, 7)}`;

export type Reservation = {
  // Replaces the reserved estimate with what the call really cost.
  settle: (actualMicroDollars: number) => Promise<void>;
};

// Reserves before the call so that parallel requests cannot all slip under the
// budget. Returns null when this request could take the month over it.
export async function reserveSpend(
  store: CounterStore,
  { amount, budget, now = new Date() }: { amount: number; budget: number; now?: Date },
): Promise<Reservation | null> {
  const key = spendKey(now);
  const settle = async (actual: number) => {
    if (actual !== amount) await store.incrementBy(key, actual - amount, MONTH_TTL_SECONDS);
  };
  const total = await store.incrementBy(key, amount, MONTH_TTL_SECONDS);
  if (total <= budget) return { settle };
  await settle(0);
  return null;
}

// Counts a visitor's questions today. The address is stored only as a keyed hash.
export async function countVisitorToday(
  store: CounterStore,
  { ip, secret, now = new Date() }: { ip: string; secret: string; now?: Date },
): Promise<number> {
  const visitor = createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
  return store.incrementBy(`claude:visitor:${now.toISOString().slice(0, 10)}:${visitor}`, 1, DAY_TTL_SECONDS);
}
