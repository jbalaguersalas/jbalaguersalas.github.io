// Browser tests: they open the site in Chromium and check it works.
import { defineConfig } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:8123";

export default defineConfig({
  testDir: "tests",
  reporter: "list",
  use: { browserName: "chromium", baseURL: BASE_URL },
  // Starts our small static server before the tests (see tests/serve.mjs)
  webServer: {
    command: "node tests/serve.mjs",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
  },
});
