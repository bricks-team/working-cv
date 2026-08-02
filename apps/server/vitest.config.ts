import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    dedupe: ["graphql"],
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["src/**/__tests__/**/*.test.ts", "scripts/**/__tests__/**/*.test.ts"],
    server: {
      deps: {
        inline: ["graphql", "@graphql-inspector/core", /@pothos\//, "graphql-yoga"],
      },
    },
  },
});
