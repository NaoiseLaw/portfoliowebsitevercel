import { test } from "node:test";
import assert from "node:assert/strict";
import { createRateLimiter } from "./rate-limit";

const options = { capacity: 3, windowMs: 60_000 };

test("allows up to capacity, then blocks", () => {
  const limiter = createRateLimiter(options);
  const results = [0, 1, 2, 3].map((now) => limiter.check("a", now).allowed);
  assert.deepEqual(results, [true, true, true, false]);
});

test("reports how long to wait", () => {
  const limiter = createRateLimiter(options);
  [0, 1, 2].forEach((now) => limiter.check("a", now));
  assert.equal(limiter.check("a", 45_000).retryAfterSeconds, 15);
});

test("recovers after the window even if the client keeps retrying", () => {
  const limiter = createRateLimiter(options);
  [0, 1, 2].forEach((now) => limiter.check("a", now));
  assert.equal(limiter.check("a", 30_000).allowed, false);
  assert.equal(limiter.check("a", 59_000).allowed, false);
  assert.equal(limiter.check("a", 60_000).allowed, true);
});

test("keeps keys independent", () => {
  const limiter = createRateLimiter(options);
  [0, 1, 2].forEach((now) => limiter.check("a", now));
  assert.equal(limiter.check("b", 3).allowed, true);
});

test("never holds more than maxKeys entries", () => {
  const limiter = createRateLimiter({ ...options, maxKeys: 2 });
  limiter.check("a", 0);
  limiter.check("b", 1);
  limiter.check("c", 2);
  assert.equal(limiter.size(), 2);
});
