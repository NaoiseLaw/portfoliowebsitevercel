import { existsSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

import {
  caseStudySlugs,
  projectSlugs,
  readSource,
  removedProjectSlugs,
} from "./content";

for (const slug of removedProjectSlugs) {
  test(`/projects/${slug} is gone`, async ({ request }) => {
    const response = await request.get(`/projects/${slug}`);

    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Page not found");
  });
}

test("removed projects have left the data and content", () => {
  for (const slug of removedProjectSlugs) {
    expect(projectSlugs).not.toContain(slug);
    expect(caseStudySlugs).not.toContain(slug);
  }
});

test("there is no way to hide a project", () => {
  expect(readSource("src/data/project-index.ts")).not.toContain("HIDDEN_PROJECT_SLUGS");
});

test("every case study belongs to a project", () => {
  expect(caseStudySlugs.filter((slug) => !projectSlugs.includes(slug))).toEqual([]);
});

test("the projects index no longer offers removed projects", async ({ request }) => {
  const html = await (await request.get("/projects")).text();

  for (const slug of removedProjectSlugs) expect(html).not.toContain(slug);
});

test("the old /work code is deleted", () => {
  for (const file of [
    "src/app/work",
    "src/components/work-project-card.tsx",
    "src/components/lightbox.tsx",
  ]) {
    expect(existsSync(path.join(process.cwd(), file)), file).toBe(false);
  }
});
