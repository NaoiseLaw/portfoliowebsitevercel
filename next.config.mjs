import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";

// Titles for the social cards. Read at build, so the card route never renders text from a request.
const postsDir = new URL("./content/", import.meta.url);
const cardTitles = Object.fromEntries(
  readdirSync(postsDir)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => [
      file.replace(/\.mdx$/, ""),
      matter(readFileSync(new URL(file, postsDir), "utf-8")).data.title,
    ]),
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { CARD_TITLES: JSON.stringify(cardTitles) },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.magicui.design" },
      { protocol: "https", hostname: "cdn.llm.report" },
      { protocol: "https", hostname: "pub-83c5db439b40468498f97946200806f7.r2.dev" },
    ],
  },
  async redirects() {
    return [
      // The old /work section duplicated /projects. Permanent redirects keep old links working.
      { source: "/work", destination: "/projects", permanent: true },
      { source: "/work/:slug", destination: "/projects/:slug", permanent: true },
      // The interview simulator is offline until it is rebuilt (stream 8).
      { source: "/simulator", destination: "/", permanent: false },
      { source: "/simulator/:path*", destination: "/", permanent: false },
      // Off the site for now. It returns later as a part of /projects.
      { source: "/consulting", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
