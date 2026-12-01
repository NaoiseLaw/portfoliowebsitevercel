import { expect, test } from "@playwright/test";

import { blogSlugs, projectSlugs } from "./content";

const PAGES = [
  "/",
  "/projects",
  `/projects/${projectSlugs[0]}`,
  "/blog",
  `/blog/${blogSlugs[0]}`,
] as const;

// Server-rendered links and buttons need text, an aria-label or an image with alt text.
const unnamedControls = (html: string): string[] => {
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, "");
  const controls = markup.match(/<(a|button)\b[^>]*>[\s\S]*?<\/\1>/g) ?? [];

  return controls.filter((control) => {
    const openingTag = control.slice(0, control.indexOf(">") + 1);
    const hasLabel = /\saria-label="[^"]*\S[^"]*"/.test(openingTag);
    const hasAlt = /<img\b[^>]*\salt="[^"]*\S[^"]*"/.test(control);
    const text = control.replace(/<[^>]+>/g, "").trim();
    return !hasLabel && !hasAlt && text === "";
  });
};

for (const path of PAGES) {
  test(`every link and button on ${path} has a name`, async ({ request }) => {
    const response = await request.get(path);

    expect(response.status()).toBe(200);
    expect(unnamedControls(await response.text()).map((c) => c.slice(0, 160))).toEqual([]);
  });
}

test("the dock, theme toggles and menu button say what they do", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const labels = Array.from(html.matchAll(/\saria-label="([^"]+)"/g), (m) => m[1]);

  for (const name of ["Home", "Projects", "Blog", "GitHub", "LinkedIn", "Open main menu"]) {
    expect(labels).toContain(name);
  }
  // Desktop header, mobile header and dock.
  expect(labels.filter((label) => label === "Toggle theme")).toHaveLength(3);
});
