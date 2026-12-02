import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3106);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// Runs against a real production build, so status codes match Vercel's.
// "http" needs no browser. "browser" uses a browser already installed on the machine
// (Microsoft Edge by default, or set E2E_BROWSER_CHANNEL), so nothing is downloaded.
export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE_URL },
  projects: [
    { name: "http", testDir: "./tests/e2e" },
    {
      name: "browser",
      testDir: "./tests/browser",
      use: { channel: process.env.E2E_BROWSER_CHANNEL ?? "msedge" },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- -H 127.0.0.1 -p ${PORT}`,
    url: `${BASE_URL}/robots.txt`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
