import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "widget-commits.spec.ts",
  outputDir: "../../test-results",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4263",
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: "node node_modules/vite/bin/vite.js preview --config tests/render/vite.config.ts --host 127.0.0.1 --port 4263 --strictPort",
    cwd: new URL("../../", import.meta.url).pathname,
    url: "http://127.0.0.1:4263",
  },
});
