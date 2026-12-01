import { NextResponse } from "next/server";

export function switchedOffResponse(): NextResponse {
  return NextResponse.json(
    { error: "The simulator is switched off", code: "SIMULATOR_DISABLED" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

// The simulator API stays off unless the server sets SIMULATOR_API_ENABLED to
// exactly "true". Leave it unset: the rebuild replaces these routes.
export function simulatorOffResponse(): NextResponse | null {
  return process.env.SIMULATOR_API_ENABLED === "true" ? null : switchedOffResponse();
}
