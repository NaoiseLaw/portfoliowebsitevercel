import type { MetadataRoute } from "next";
import { getBlogPosts } from "@/data/blog";
import { DATA } from "@/data/resume";

// /simulator and /consulting redirect for now, so they are not listed.
const STATIC_PATHS = ["/", "/projects", "/blog"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getBlogPosts();
  const projects = [
    ...DATA.projects,
    ...DATA.consultingProjects,
    ...DATA.otherProjects,
  ];

  const paths = [
    ...STATIC_PATHS,
    ...posts.map((post) => `/blog/${post.slug}`),
    ...projects.map((project) => `/projects/${project.slug}`),
  ];

  return paths.map((path) => ({ url: `${DATA.url}${path}` }));
}
