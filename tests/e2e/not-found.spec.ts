import { expect, test } from "@playwright/test";

import { blogSlugs } from "./content";

const MISSING_PATHS = [
  "/blog/does-not-exist",
  // A real folder under content/, but not a post.
  "/blog/projects",
  // Encoded traversal must not reach files outside the posts folder.
  "/blog/..%2FREADME",
  "/blog/projects%2Fsecond-bite",
  "/projects/does-not-exist",
] as const;

for (const missing of MISSING_PATHS) {
  test(`${missing} returns the 404 page`, async ({ request }) => {
    const response = await request.get(missing);

    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Page not found");
  });
}

test("there are blog posts to check", () => {
  expect(blogSlugs.length).toBeGreaterThan(0);
});

for (const slug of blogSlugs) {
  test(`/blog/${slug} still loads`, async ({ request }) => {
    const response = await request.get(`/blog/${slug}`);

    expect(response.status()).toBe(200);
  });
}
