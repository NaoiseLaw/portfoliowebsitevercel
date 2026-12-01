import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Expected URLs are read from the same files the site is built from.
const mdxSlugs = (dir: string): string[] =>
  readdirSync(path.join(process.cwd(), dir))
    .filter((file) => path.extname(file) === ".mdx")
    .map((file) => path.basename(file, ".mdx"));

export const readSource = (file: string): string =>
  readFileSync(path.join(process.cwd(), file), "utf-8");

export const blogSlugs = mdxSlugs("content");

export const caseStudySlugs = mdxSlugs("content/projects");

export const resumeSource = readSource("src/data/resume.tsx");

// resume.tsx contains JSX, so slugs are matched in its text instead of importing it.
export const projectSlugs = Array.from(
  resumeSource.matchAll(/\bslug: "([a-z0-9-]+)"/g),
  (match) => match[1],
);

// Projects taken off the site. Their files remain in git history.
export const removedProjectSlugs = [
  "3d-portfolio-simulator",
  "90-day-business-improvement-plans",
  "first-portfolio-website",
  "todo-tool",
  "custom-sportswear-ecommerce",
  "instagram-growth-network",
] as const;
