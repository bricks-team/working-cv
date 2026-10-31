import { defineConfig } from "vitest/config";

export default defineConfig({
  cacheDir: ".artifacts/vitest",
  test: {
    allowOnly: false,
    fsModuleCachePath: ".artifacts/vitest-modules",
    setupFiles: ["../../scripts/vitest-setup.ts"],
  },
});
