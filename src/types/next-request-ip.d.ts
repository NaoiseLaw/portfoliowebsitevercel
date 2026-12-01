// Temporary shim. Next 15 removed NextRequest.ip, and two API routes owned by other
// streams still read it after checking the x-forwarded-for header.
// Delete this file once neither route mentions it.
import "next/server";

declare module "next/server" {
  interface NextRequest {
    readonly ip?: string;
  }
}
