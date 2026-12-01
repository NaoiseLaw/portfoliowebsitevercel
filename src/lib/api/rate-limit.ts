// Fixed-window rate limiter held in memory. On serverless this is per instance,
// so it slows one noisy client but is not a spend cap. The hard limit has to come
// from the model provider or a shared store.

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

type Window = { count: number; resetAtMs: number };

type Options = { capacity: number; windowMs: number; maxKeys?: number };

const ALLOWED: RateLimitResult = { allowed: true, retryAfterSeconds: 0 };

export function createRateLimiter({ capacity, windowMs, maxKeys = 5_000 }: Options) {
  const windows = new Map<string, Window>();

  // Drop expired windows first, then the oldest ones, so memory stays bounded.
  const makeRoom = (nowMs: number) => {
    windows.forEach((window, key) => {
      if (nowMs >= window.resetAtMs) windows.delete(key);
    });
    while (windows.size >= maxKeys) {
      windows.delete(windows.keys().next().value as string);
    }
  };

  return {
    check(key: string, nowMs: number = Date.now()): RateLimitResult {
      const current = windows.get(key);

      if (!current || nowMs >= current.resetAtMs) {
        windows.delete(key);
        if (windows.size >= maxKeys) makeRoom(nowMs);
        windows.set(key, { count: 1, resetAtMs: nowMs + windowMs });
        return ALLOWED;
      }

      // A blocked request must not move the window, or retries would never recover.
      if (current.count >= capacity) {
        return { allowed: false, retryAfterSeconds: Math.ceil((current.resetAtMs - nowMs) / 1000) };
      }

      windows.set(key, { ...current, count: current.count + 1 });
      return ALLOWED;
    },
    size: () => windows.size,
  };
}
