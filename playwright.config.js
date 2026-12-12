import { defineConfig } from "@playwright/test";

/* Runs against the production build: `npm run build && npm test`.
   Browsers are installed once with `npx playwright install`. */
export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: 1, // several browsers running WebGL at once would overload a laptop
  reporter: "list",
  use: { baseURL: "http://localhost:4173" },
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
