// Small checks shared by API routes.

// Vercel overwrites x-forwarded-for with the real client address.
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown"
  );
}

// True when a browser on another site sent the request. Requests with no Origin
// header (scripts, curl) pass, so this is not a defence against direct abuse.
export function isCrossOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (origin === null) return false;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

// Returns null when the body is larger than the limit.
export async function readLimitedText(req: Request, maxBytes: number): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) return null;
  const text = await req.text();
  return new TextEncoder().encode(text).byteLength > maxBytes ? null : text;
}
