import { DATA } from "@/data/resume";
import { renderCard } from "./card";

export const runtime = "edge";

// The general card. It reads nothing from the request, so text added to the address is ignored.
export function GET() {
  return renderCard(DATA.name);
}
