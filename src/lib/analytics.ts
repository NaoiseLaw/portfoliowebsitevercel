// Umami Cloud page analytics. Nothing is added until the website id is set.
// The id is public: it appears in the page for every visitor.

const SCRIPT_SRC = "https://cloud.umami.is/script.js";
// Stops local and preview builds being counted.
const LIVE_DOMAINS = "naoiselaw.com,www.naoiselaw.com";
const WEBSITE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type UmamiScript = { src: string; "data-website-id": string; "data-domains": string };

export function umamiScript(websiteId: string | undefined): UmamiScript | null {
  const id = websiteId?.trim() ?? "";
  if (!WEBSITE_ID.test(id)) return null;
  return { src: SCRIPT_SRC, "data-website-id": id, "data-domains": LIVE_DOMAINS };
}
