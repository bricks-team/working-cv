import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const repositoryRoot = resolve(import.meta.dirname, "../..");
const serverPort = process.env.E2E_SERVER_PORT ?? "8787";
const webPort = process.env.E2E_WEB_PORT ?? "3000";
const serverUrl = `http://localhost:${serverPort}`;
const webUrl = `http://localhost:${webPort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: webUrl,
    storageState: resolve(repositoryRoot, ".e2e/storage-state.json"),
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: [
    {
      command: "yarn workspace @working-cv/server dev:e2e",
      cwd: repositoryRoot,
      env: { E2E_SERVER_PORT: serverPort, E2E_WEB_PORT: webPort },
      url: `${serverUrl}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `yarn workspace @working-cv/web dev --port ${webPort}`,
      cwd: repositoryRoot,
      env: { VITE_SERVER_URL: serverUrl },
      url: webUrl,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
