import { defineConfig } from "vitest/config";

export default defineConfig({
  cacheDir: ".artifacts/vitest",
  resolve: {
    dedupe: ["graphql"],
    tsconfigPaths: true,
  },
  test: {
    allowOnly: false,
    fsModuleCachePath: ".artifacts/vitest-modules",
    setupFiles: ["../../scripts/vitest-setup.ts"],
    environment: "node",
    include: ["src/**/*.test.ts"],
    pool: "threads",
    server: {
      deps: {
        inline: ["graphql", /@pothos\//, "graphql-yoga", "@cloudflare/workers-oauth-provider"],
      },
    },
  },
});
