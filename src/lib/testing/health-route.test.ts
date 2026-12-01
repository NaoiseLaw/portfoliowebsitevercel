import { test } from "node:test";
import assert from "node:assert/strict";
import * as health from "@/app/api/health/route";

test("is evaluated on every request, not frozen at build time", () => {
  assert.equal((health as { dynamic?: string }).dynamic, "force-dynamic");
});

test("reports ok with the current time and forbids caching", async () => {
  const before = Date.now();
  const res = await health.GET();
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, "ok");
  assert.ok(Date.parse(data.time) >= before);
  assert.equal(res.headers.get("cache-control"), "no-store");
});
