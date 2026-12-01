import { expect, test, type APIRequestContext } from "@playwright/test";

import { blogSlugs } from "./content";

// Social cards must only ever show words that come from the site itself.
const card = async (request: APIRequestContext, url: string): Promise<Buffer> => {
  const response = await request.get(url);

  expect(response.status(), url).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/png");
  return response.body();
};

test("text in the address is ignored", async ({ request }) => {
  const plain = await card(request, "/og");

  for (const query of ["title=Words+he+never+wrote", "title=x&subtitle=y", "slug=nope"]) {
    expect((await card(request, `/og?${query}`)).equals(plain), query).toBe(true);
  }
});

for (const path of ["/og/does-not-exist", "/og/Words%20he%20never%20wrote", "/og/..%2FREADME"]) {
  test(`${path} is a 404`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}

test("each post has its own card", async ({ request }) => {
  const cards = await Promise.all(
    ["/og", ...blogSlugs.map((slug) => `/og/${slug}`)].map((url) => card(request, url)),
  );

  expect(new Set(cards.map((image) => image.toString("base64"))).size).toBe(cards.length);
});

for (const slug of blogSlugs) {
  test(`/blog/${slug} points its previews at its own card`, async ({ request }) => {
    const html = await (await request.get(`/blog/${slug}`)).text();
    const expected = `https://naoiselaw.com/og/${slug}`;

    expect(html).toContain(`<meta property="og:image" content="${expected}"/>`);
    expect(html).toContain(`<meta name="twitter:image" content="${expected}"/>`);
    expect(html).not.toContain("/og?title=");
  });
}
