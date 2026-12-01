import { NextResponse } from "next/server";

// Without this Next.js renders the response once at build time and serves it from cache.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { status: "ok", domain: process.env.NEXT_PUBLIC_SITE_URL || null, time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
