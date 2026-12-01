import { NextRequest, NextResponse } from "next/server";
import { incrementFaq, topFaqs } from "../_store";
import { simulatorOffResponse } from "../_kill-switch";

// Without this, Next.js 14 runs GET once at build time and serves that answer.
export const dynamic = "force-dynamic";

export async function GET() {
  const off = simulatorOffResponse();
  if (off) return off;

  const items = await topFaqs(20);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const off = simulatorOffResponse();
  if (off) return off;

  const { question } = await req.json();
  if (!question || typeof question !== "string") {
    return NextResponse.json({ error: "Invalid question" }, { status: 400 });
  }
  await incrementFaq(question);
  return NextResponse.json({ ok: true });
}


