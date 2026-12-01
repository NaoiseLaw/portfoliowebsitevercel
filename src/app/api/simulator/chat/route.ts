import { switchedOffResponse } from "../_kill-switch";

// The old chat has been removed, so no flag brings it back. The route stays so
// that old callers get a clear answer until the rebuild replaces it.
export async function POST() {
  return switchedOffResponse();
}
