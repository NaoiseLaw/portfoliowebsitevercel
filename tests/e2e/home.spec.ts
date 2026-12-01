import { expect, test } from "@playwright/test";

import { resumeSource } from "./content";

test("the home page has no links that go nowhere", async ({ request }) => {
  const response = await request.get("/");
  const html = await response.text();

  expect(response.status()).toBe(200);
  expect(html.match(/<a\b[^>]*\bhref="#?"[^>]*>/g) ?? []).toEqual([]);
});

test("entries without a link are still shown", async ({ request }) => {
  const html = await (await request.get("/")).text();

  expect(html).toContain("180° Consultancy LSE");
  expect(html).toContain("Google &amp; Professional Certifications");
});

test("no placeholder phone number is left in the site data", () => {
  expect(resumeSource).not.toContain("+123456789");
});
