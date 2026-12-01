// Run: node --test src/app/simulator/claims.test.mjs
//
// The simulator page is offline, but the repo is public. These tests keep banned
// and unsourced claims out of it (GUARDRAILS.md and the knowledge base).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../../../public/simulator/index.html", import.meta.url), "utf8");

const REMOVED = {
  "accuracy figure": /\b(85|92|94)\s?%|\d\s?% accuracy/i,
  "money figure": /\$\s?\d/,
  "headcount claim": /\d+\+\s*(people|staff)|led teams/i,
  "government adoption": /government/i,
  "operations claim": /managed [^"'<]*operations|coordinate [^"'<]*operations/i,
  "title not held": /Product (Manager|Leader)|Innovation Designer/i,
  "self-description": /Leadership-focused|Passionate about|user-centred|user-centered/i,
  "stale timing": /recently won/i,
};

function between(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `block not found: ${start}`);
  return html.slice(from, to);
}

for (const [name, pattern] of Object.entries(REMOVED)) {
  test(`no ${name}`, () => {
    assert.doesNotMatch(html, pattern);
  });
}

test("greetings and suggested questions carry no figures", () => {
  assert.doesNotMatch(between("const questionSets", "// Refresh question options"), /\d/);
  assert.doesNotMatch(between("const greeting =", "document.getElementById('dialogue-content')"), /\d/);
});

test("each topic keyword picks out exactly one character", () => {
  const roles = [...html.matchAll(/createCharacter\('[^']+', '([^']+)'/g)].map((match) => match[1]);
  const keywords = new Set([...html.matchAll(/role\.includes\('([^']+)'\)/g)].map((match) => match[1]));
  assert.equal(roles.length, 3);
  assert.equal(keywords.size, 2, "two keywords, the third topic is the fallback");
  for (const keyword of keywords) {
    assert.equal(roles.filter((role) => role.includes(keyword)).length, 1, keyword);
    assert.ok(html.includes(`'${keyword}': [`), `question set for ${keyword}`);
  }
});

const repoFile = (relative) => readFileSync(new URL(`../../../${relative}`, import.meta.url), "utf8");

test("the chat route no longer quotes the withdrawn headcount", () => {
  assert.doesNotMatch(repoFile("src/app/api/simulator/chat/route.ts"), /17 people|7 pods/i);
});

test("the testing checklist no longer expects an accuracy figure", () => {
  assert.doesNotMatch(repoFile("TESTING_CHECKLIST.md"), /94\s?%/);
});

test("the testing checklist expects no unsourced claim", () => {
  assert.doesNotMatch(repoFile("TESTING_CHECKLIST.md"), /20\+\s*people|government adoption/i);
});

test("the testing checklist words the fund figure as approved", () => {
  const lines = repoFile("TESTING_CHECKLIST.md").split(/\r?\n/).filter((line) => line.includes("$1.5B"));
  assert.ok(lines.length > 0, "the true claim is kept");
  for (const line of lines) {
    assert.ok(line.includes("Ran financial operations for five PE funds ($1.5B AUM)"), line.trim());
  }
});

test("the page script still parses", () => {
  const script = between("// Scene setup", "</script>");
  assert.doesNotThrow(() => new Function(script));
});
