import { expect, test } from "@playwright/test";

import { caseStudySlugs, resumeSource } from "./content";

const NO_FOLLOW = { maxRedirects: 0 } as const;

test("/work permanently redirects to /projects", async ({ request }) => {
  const response = await request.get("/work", NO_FOLLOW);

  expect(response.status()).toBe(308);
  expect(response.headers()["location"]).toBe("/projects");
});

test("there are case studies to check", () => {
  expect(caseStudySlugs.length).toBeGreaterThan(0);
});

for (const slug of caseStudySlugs) {
  test(`/work/${slug} redirects to a live project page`, async ({ request }) => {
    const redirect = await request.get(`/work/${slug}`, NO_FOLLOW);

    expect(redirect.status()).toBe(308);
    expect(redirect.headers()["location"]).toBe(`/projects/${slug}`);

    const target = await request.get(`/projects/${slug}`, NO_FOLLOW);
    expect(target.status()).toBe(200);
  });
}

for (const path of ["/simulator", "/simulator/index.html"] as const) {
  test(`${path} goes home while the simulator is offline`, async ({ request }) => {
    const response = await request.get(path, NO_FOLLOW);

    expect(response.status()).toBe(307);
    expect(response.headers()["location"]).toBe("/");
  });
}

test("no project offers the offline simulator", () => {
  expect(resumeSource).not.toContain('url: "/simulator"');
});

test("/consulting temporarily goes home", async ({ request }) => {
  const response = await request.get("/consulting", NO_FOLLOW);

  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toBe("/");
});

test("an unknown /work slug ends in a 404", async ({ request }) => {
  const response = await request.get("/work/does-not-exist");

  expect(response.status()).toBe(404);
});
