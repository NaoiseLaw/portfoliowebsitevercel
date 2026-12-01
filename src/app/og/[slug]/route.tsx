import { renderCard } from "../card";

// Edge, because next/og cannot build under the Node runtime on Windows in Next 14.
export const runtime = "edge";

// Post titles by slug, read from content/ at build time (see next.config.mjs).
const TITLES: Readonly<Record<string, string>> = JSON.parse(process.env.CARD_TITLES ?? "{}");

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } | Promise<{ slug: string }> },
) {
  // Awaiting works before and after Next made params a Promise.
  const { slug } = await params;
  if (!Object.prototype.hasOwnProperty.call(TITLES, slug)) {
    return new Response("Not found", { status: 404 });
  }
  return renderCard(TITLES[slug]);
}
