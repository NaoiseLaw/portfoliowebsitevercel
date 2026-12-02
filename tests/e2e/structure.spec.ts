import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

// Page structure that crawlers and screen readers rely on. Self-contained, like smoke.spec.ts.
const mdxSlugs = (dir: string): string[] =>
  readdirSync(path.join(process.cwd(), dir))
    .filter((file) => path.extname(file) === ".mdx")
    .map((file) => path.basename(file, ".mdx"));

const projectSlugs = Array.from(
  readFileSync(path.join(process.cwd(), "src/data/resume.tsx"), "utf-8").matchAll(
    /\bslug: "([a-z0-9-]+)"/g,
  ),
  (match) => match[1],
);

const PAGES = [
  "/",
  "/projects",
  "/blog",
  ...mdxSlugs("content").map((slug) => `/blog/${slug}`),
  ...projectSlugs.map((slug) => `/projects/${slug}`),
];

const withoutScripts = (html: string): string => html.replace(/<script\b[\s\S]*?<\/script>/g, "");

for (const page of PAGES) {
  test(`${page} has exactly one h1`, async ({ request }) => {
    const html = withoutScripts(await (await request.get(page)).text());

    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
  });

  // A hidden segment plus a loading placeholder means the real page is swapped in by
  // JavaScript. Without it, crawlers and link previews see an empty skeleton.
  test(`${page} is complete in the served HTML`, async ({ request }) => {
    const html = await (await request.get(page)).text();

    expect(html).not.toMatch(/<div hidden id="S:\d+"/);
    expect(html).not.toMatch(/<template id="B:\d+"/);
  });
}
