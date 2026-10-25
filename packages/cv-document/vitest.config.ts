import { defineConfig } from "vitest/config";

export default defineConfig({
  cacheDir: ".artifacts/vitest",
  test: { allowOnly: false, setupFiles: ["../../scripts/vitest-setup.ts"] },
});
