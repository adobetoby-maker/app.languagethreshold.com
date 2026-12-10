import { defineConfig, devices } from "@playwright/test";
// Phone sizing uses Chromium; this does not certify Safari or a locked iPhone.
// Synthetic sessions and intercepted provider calls require no live AI credentials.
export default defineConfig({
  testDir: "e2e",
  testMatch: /build56-parity\.spec\.ts/,
  timeout: 60000,
  expect: { timeout: 20000 },
  workers: 1,
  use: { baseURL: "http://localhost:3487", channel: "chrome", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["iPhone 15"], browserName: "chromium" } },
  ],
  webServer: {
    command: "npx vite dev --port 3487 --strictPort",
    env: {
      VITE_SUPABASE_URL: "https://pollhlkgltdkdskdzsgd.supabase.co",
      VITE_SUPABASE_PUBLISHABLE_KEY: "fixture-key",
    },
    url: "http://localhost:3487",
    timeout: 120000,
    reuseExistingServer: true,
  },
});
