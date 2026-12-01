import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

// Behaviour that must survive a framework upgrade. Self-contained on purpose,
// so it merges cleanly with the other end-to-end tests.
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

for (const page of PAGES) {
  test(`${page} renders with a title and a heading`, async ({ request }) => {
    const response = await request.get(page);
    const html = await response.text();

    expect(response.status()).toBe(200);
    expect(html).toMatch(/<title>[^<]*Naoise Law[^<]*<\/title>/);
    // The home page has no h1 yet; every other page does.
    expect(html).toMatch(page === "/" ? /<h2\b/ : /<h1\b/);
  });
}

test("a project page shows its own title and description", async ({ request }) => {
  const html = await (await request.get("/projects/alexander-hr-chatbot")).text();

  expect(html).toContain("<title>Alexander AI HR Assistant | Naoise Law</title>");
  expect(html).toContain('rel="canonical" href="https://naoiselaw.com/projects/alexander-hr-chatbot"');
});

test("blog code blocks are still highlighted", async ({ request }) => {
  const html = await (await request.get("/blog/ai-agent-skills")).text();

  expect(html).toContain("data-rehype-pretty-code-figure");
  expect(html).toContain("--shiki");
});

test("the home page About text is rendered from Markdown inside its styled block", async ({ request }) => {
  const html = await (await request.get("/")).text();

  expect(html).toMatch(/class="prose[^"]*text-muted-foreground[^"]*"/);
  expect(html).toContain("I build AI systems that actually work");
});

test("an unknown project is a 404", async ({ request }) => {
  expect((await request.get("/projects/does-not-exist")).status()).toBe(404);
});

test("the simulator still redirects home", async ({ request }) => {
  const response = await request.get("/simulator", { maxRedirects: 0 });

  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toBe("/");
});

test("feeds, robots and health respond", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("<loc>https://naoiselaw.com/blog</loc>");

  const rss = await request.get("/rss.xml");
  expect(rss.status()).toBe(200);
  expect(rss.headers()["content-type"]).toContain("application/xml");

  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/api/health")).status()).toBe(200);
});

// These read files from disk, so they must be built ahead of time, not per request.
test("pages and feeds are still prebuilt", () => {
  const manifest = JSON.parse(
    readFileSync(path.join(process.cwd(), ".next/prerender-manifest.json"), "utf-8"),
  ) as { routes: Record<string, unknown> };

  for (const route of ["/", "/blog", "/projects", "/rss.xml", "/sitemap.xml", "/robots.txt"]) {
    expect(Object.keys(manifest.routes), route).toContain(route);
  }
});

test("the social card route returns an image", async ({ request }) => {
  const response = await request.get("/og?title=Blog");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/png");
});
