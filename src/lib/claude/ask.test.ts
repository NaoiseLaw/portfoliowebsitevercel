// The shared Claude library, used the way a second feature (the simulator) would.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { askClaude, loadClaudeSettings } from "@/lib/claude";
import { createFakeServices, FAKE_STORE_URL } from "@/lib/testing/fake-services";

const realFetch = globalThis.fetch;
let services = createFakeServices();

const env = {
  ANTHROPIC_API_KEY: "test-key-not-real",
  CHAT_MONTHLY_BUDGET_USD: "5",
  UPSTASH_REDIS_REST_URL: FAKE_STORE_URL,
  UPSTASH_REDIS_REST_TOKEN: "test-token",
};

const settingsFrom = (overrides: Record<string, string | undefined> = {}) => {
  const loaded = loadClaudeSettings({ ...env, ...overrides });
  assert.ok(loaded.ok, loaded.ok ? "" : loaded.missing.join(", "));
  return loaded.value;
};

const request = { visitorIp: "192.0.2.1", system: "You are an interviewer.", question: "Ready?" };

beforeEach(() => {
  services = createFakeServices();
  globalThis.fetch = services.fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("defaults to Haiku and allows Sonnet 5.5, nothing else", () => {
  assert.equal(settingsFrom().model.id, "claude-haiku-5-5");
  assert.equal(settingsFrom({ CHAT_MODEL: "" }).model.id, "claude-haiku-5-5");
  assert.equal(settingsFrom({ CHAT_MODEL: "claude-sonnet-5-5" }).model.id, "claude-sonnet-5-5");
  for (const model of ["claude-opus-5-5", "claude-sonnet-5", "gemini-2.5-flash"]) {
    const loaded = loadClaudeSettings({ ...env, CHAT_MODEL: model });
    assert.deepEqual(loaded.ok ? [] : loaded.missing, ["CHAT_MODEL"], model);
  }
});

test("answers with the caller's own instructions and records the spend", async () => {
  const result = await askClaude(settingsFrom(), request);
  assert.deepEqual(result, { status: "ok", text: "Stub answer" });
  assert.equal(services.modelCalls[0].body.system[0].text, request.system);
  assert.ok(services.spend() > 0);
});

test("runs Sonnet at low effort", async () => {
  await askClaude(settingsFrom({ CHAT_MODEL: "claude-sonnet-5-5" }), request);
  assert.deepEqual(services.modelCalls[0].body.output_config, { effort: "low" });
  assert.equal("thinking" in services.modelCalls[0].body, false);
});

test("shares one visitor limit and one budget across features", async () => {
  const settings = settingsFrom({ CHAT_DAILY_LIMIT_PER_IP: "2" });
  await askClaude(settings, request);
  await askClaude(settings, { ...request, system: "You are the site chat." });
  assert.deepEqual(await askClaude(settings, request), { status: "visitor-limit" });
  assert.equal([...services.data.keys()].filter((key) => key.startsWith("claude:spend:")).length, 1);
});

test("reports refusals, empty replies, budget and failures as statuses", async () => {
  services.state.reply = { kind: "message", stopReason: "refusal" };
  assert.deepEqual(await askClaude(settingsFrom(), request), { status: "refused" });

  services.state.reply = { kind: "message", content: [] };
  assert.deepEqual(await askClaude(settingsFrom(), request), { status: "empty" });

  const tiny = settingsFrom({ CHAT_MONTHLY_BUDGET_USD: "0.000001" });
  assert.deepEqual(await askClaude(tiny, request), { status: "budget-exhausted" });

  services.state.reply = { kind: "status", status: 500 };
  assert.deepEqual(await askClaude(settingsFrom(), request), { status: "failed" });

  services.state.storeDown = true;
  assert.deepEqual(await askClaude(settingsFrom(), request), { status: "failed" });
});

const keyOnly = () => {
  const loaded = loadClaudeSettings({ ANTHROPIC_API_KEY: "test-key-not-real", CHAT_DAILY_LIMIT_PER_IP: "3" });
  assert.ok(loaded.ok);
  return loaded.value;
};

test("needs only a key: the spend guard is optional", () => {
  assert.equal(keyOnly().spendGuard, null);
  assert.ok(settingsFrom().spendGuard);
  const half = loadClaudeSettings({ ...env, UPSTASH_REDIS_REST_TOKEN: undefined });
  assert.deepEqual(half.ok ? [] : half.missing, ["UPSTASH_REDIS_REST_TOKEN"]);
});

test("keeps the visitor limit in memory without the guard", async () => {
  const visitor = { ...request, visitorIp: "192.0.2.50" };
  const statuses = [];
  for (let i = 0; i < 4; i += 1) statuses.push((await askClaude(keyOnly(), visitor)).status);
  assert.deepEqual(statuses, ["ok", "ok", "ok", "visitor-limit"]);
  assert.equal(services.data.size, 0);
});
