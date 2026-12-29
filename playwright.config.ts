import { defineConfig } from "@playwright/test";
/* Uses the production build: run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e", timeout: 45_000, workers: 6, fullyParallel: true, retries: 0, reporter: "list",
  use: { baseURL: "http://localhost:3217", locale: "en-IN", screenshot: "only-on-failure", launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } },
  webServer: { command: "npx next start -p 3217", port: 3217, reuseExistingServer: true, env: { RATE_LIMIT_PER_MINUTE: "400", ANTHROPIC_API_KEY: "" } },
});
