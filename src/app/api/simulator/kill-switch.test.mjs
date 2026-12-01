// Run: node --test src/app/api/simulator/kill-switch.test.mjs
//
// Loads the real route files with the TypeScript compiler already installed. The
// store is replaced with recorders, so the tests make no network call and show
// what a request reached. Any other import fails the load.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const { NextRequest, NextResponse } = require("next/server");
const here = path.dirname(fileURLToPath(import.meta.url));

const FLAG = "SIMULATOR_API_ENABLED";
const OFF_VALUES = [undefined, "", "false", "1", "TRUE", "true "];
const savedEnv = { ...process.env };

let reached = [];
const record = (name, result) => async () => {
  reached.push(name);
  return result;
};

const stubs = {
  "next/server": { NextRequest, NextResponse },
  "../_store": {
    incrementFaq: record("store:increment"),
    topFaqs: record("store:top", ["a question"]),
  },
};

const read = (file) => readFileSync(path.join(here, file), "utf8");

function load(file) {
  const { outputText } = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const loaded = { exports: {} };
  const resolve = (id) => {
    if (id === "../_kill-switch") return load("_kill-switch.ts");
    if (id in stubs) return stubs[id];
    throw new Error(`unstubbed import: ${id}`);
  };
  new Function("require", "module", "exports", outputText)(resolve, loaded, loaded.exports);
  return loaded.exports;
}

const post = (pathname, body) =>
  new NextRequest(`https://example.test${pathname}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const chatRequest = () =>
  post("/api/simulator/chat", { message: "hello", persona: { quirk: "x".repeat(200_000) } });
const faqRequest = () => post("/api/simulator/faq", { question: "hello" });

function setFlag(value) {
  if (value === undefined) delete process.env[FLAG];
  else process.env[FLAG] = value;
}

async function assertSwitchedOff(response, value) {
  assert.equal(response.status, 503, `flag ${JSON.stringify(value)}`);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    error: "The simulator is switched off",
    code: "SIMULATOR_DISABLED",
  });
}

beforeEach(() => {
  reached = [];
});

afterEach(() => {
  process.env = { ...savedEnv };
});

test("chat POST answers switched off whatever the flag says", async () => {
  const chat = load("chat/route.ts");
  for (const value of [...OFF_VALUES, "true"]) {
    setFlag(value);
    const request = chatRequest();
    await assertSwitchedOff(await chat.POST(request), value);
    assert.equal(request.bodyUsed, false, "body must not be read");
  }
});

test("chat route carries no model code", () => {
  const source = read("chat/route.ts");
  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);
  assert.deepEqual(imports, ["../_kill-switch"]);
  assert.doesNotMatch(source, /gemini|generative|GOOGLE_/i);
});

test("faq GET is off unless the flag is exactly 'true'", async () => {
  const faq = load("faq/route.ts");
  for (const value of OFF_VALUES) {
    setFlag(value);
    await assertSwitchedOff(await faq.GET(), value);
  }
  assert.deepEqual(reached, []);
});

test("faq POST is off unless the flag is exactly 'true'", async () => {
  const faq = load("faq/route.ts");
  for (const value of OFF_VALUES) {
    setFlag(value);
    const request = faqRequest();
    await assertSwitchedOff(await faq.POST(request), value);
    assert.equal(request.bodyUsed, false, "body must not be read");
  }
  assert.deepEqual(reached, []);
});

test("faq GET is evaluated per request, not baked in at build time", () => {
  assert.equal(load("faq/route.ts").dynamic, "force-dynamic");
});

test("the flag set to 'true' restores both faq handlers", async () => {
  const faq = load("faq/route.ts");
  setFlag("true");

  const list = await faq.GET();
  assert.deepEqual(await list.json(), { items: ["a question"] });

  const saved = await faq.POST(faqRequest());
  assert.deepEqual(await saved.json(), { ok: true });

  assert.deepEqual(reached, ["store:top", "store:increment"]);
});
