import { defineConfig } from "@playwright/test";

const ci = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "tests/browser",
  testMatch: "**/*.browser.ts",
  forbidOnly: ci,
  reporter: ci ? "github" : "list",
  use: { baseURL: "http://localhost:5291", browserName: "chromium", colorScheme: "dark" },
  webServer: {
    command: "bun tests/browser/serve.ts",
    url: "http://localhost:5291/",
    reuseExistingServer: false,
  },
});
