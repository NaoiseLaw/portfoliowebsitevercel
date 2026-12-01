import { expect, test } from "@playwright/test";

const SITE = "https://naoiselaw.com";

// Removing pages must not leave links to them, or to missing files, anywhere on the site.
test("every internal link and image on every listed page resolves", async ({ request }) => {
  test.setTimeout(180_000);
  const xml = await (await request.get("/sitemap.xml")).text();
  const pages = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1].slice(SITE.length));
  expect(pages.length).toBeGreaterThan(0);

  const foundOn = new Map<string, string>();
  for (const page of pages) {
    const html = (await (await request.get(page)).text()).replace(/<script\b[\s\S]*?<\/script>/g, "");
    for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const target = match[1].replace(/&amp;/g, "&").replace(SITE, "").split("#")[0];
      const internal = target.startsWith("/") && !target.startsWith("//");
      // Build assets and the Vercel script are not content links.
      if (!internal || /^\/(_next|_vercel)\//.test(target)) continue;
      if (!foundOn.has(target)) foundOn.set(target, page);
    }
  }

  const broken: string[] = [];
  for (const [target, page] of foundOn) {
    const status = (await request.get(target)).status();
    if (status !== 200) broken.push(`${status} ${target} (on ${page})`);
  }

  expect(broken).toEqual([]);
});
