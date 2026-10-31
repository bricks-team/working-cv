import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  cacheDir: ".artifacts/vitest",
  plugins: [react()],
  test: {
    allowOnly: false,
    fsModuleCachePath: ".artifacts/vitest-modules",
    setupFiles: ["../../scripts/vitest-setup.ts"],
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    pool: "threads",
  },
});
