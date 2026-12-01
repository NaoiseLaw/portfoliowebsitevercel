import { expect, test, type APIRequestContext } from "@playwright/test";

import { blogSlugs, projectSlugs, removedProjectSlugs } from "./content";

const SITE = "https://naoiselaw.com";

const sitemapPaths = async (request: APIRequestContext): Promise<string[]> => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);

  const xml = await response.text();
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
  for (const url of urls) expect(url.startsWith(`${SITE}/`)).toBe(true);

  return urls.map((url) => url.slice(SITE.length));
};

test("the sitemap lists every public page exactly once", async ({ request }) => {
  const paths = await sitemapPaths(request);
  const expected = [
    "/",
    "/projects",
    "/blog",
    ...blogSlugs.map((slug) => `/blog/${slug}`),
    ...projectSlugs.map((slug) => `/projects/${slug}`),
  ];

  expect([...paths].sort()).toEqual([...expected].sort());
});

test("the sitemap leaves out redirected and removed pages", async ({ request }) => {
  const paths = await sitemapPaths(request);

  expect(paths.filter((p) => /^\/(work|consulting|simulator)/.test(p))).toEqual([]);
  for (const slug of removedProjectSlugs) {
    expect(paths).not.toContain(`/projects/${slug}`);
  }
});

test("every sitemap page loads without a redirect", async ({ request }) => {
  const paths = await sitemapPaths(request);
  const results = await Promise.all(
    paths.map(async (p) => {
      const response = await request.get(p, { maxRedirects: 0 });
      return { path: p, status: response.status() };
    }),
  );

  expect(results.filter((r) => r.status !== 200)).toEqual([]);
});

test("robots.txt points at the absolute sitemap address", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();

  expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});
