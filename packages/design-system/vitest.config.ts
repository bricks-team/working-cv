import { defineConfig } from "vitest/config";

export default defineConfig({
  cacheDir: ".artifacts/vitest",
  test: {
    allowOnly: false,
    fsModuleCachePath: ".artifacts/vitest-modules",
    pool: "threads",
    projects: [
      {
        test: {
          allowOnly: false,
          setupFiles: ["../../scripts/vitest-setup.ts"],
          name: "node",
          environment: "node",
          include: ["**/*.test.ts"],
        },
      },
      {
        test: {
          allowOnly: false,
          setupFiles: ["../../scripts/vitest-setup.ts", "./vitest.setup.ts"],
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
        },
      },
    ],
  },
});
