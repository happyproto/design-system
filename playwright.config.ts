import { defineConfig } from "@playwright/test";

const ci = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "tests/browser",
  testMatch: "**/*.browser.ts",
  forbidOnly: ci,
  reporter: ci ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:5291", colorScheme: "dark" },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" }, testMatch: ["**/guard.browser.ts", "**/tables.browser.ts", "**/dialogs.browser.ts", "**/page-header.browser.ts", "**/controls.browser.ts", "**/top-bar.browser.ts"] },
  ],
  webServer: {
    command: "bun tests/browser/serve.ts",
    url: "http://127.0.0.1:5291/",
    reuseExistingServer: false,
  },
});
