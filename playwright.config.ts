import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3106);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// HTTP-level tests against a real production build, so status codes match Vercel's.
// Only the request fixture is used, so no browser download is needed.
export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE_URL },
  webServer: {
    command: `npm run build && npm run start -- -H 127.0.0.1 -p ${PORT}`,
    url: `${BASE_URL}/robots.txt`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
