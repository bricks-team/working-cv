import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const serverDeps = {
  inline: ["graphql", /@pothos\//, "graphql-yoga"],
};

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ["graphql"],
    tsconfigPaths: true,
  },
  test: {
    pool: "threads",
    projects: [
      {
        resolve: { tsconfigPaths: true },
        test: {
          environment: "node",
          include: ["src/**/*.test.ts"],
          name: "node",
          server: { deps: serverDeps },
        },
      },
      {
        plugins: [react()],
        resolve: { tsconfigPaths: true },
        test: {
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          name: "dom",
          setupFiles: ["./vitest.setup.ts"],
        },
      },
    ],
  },
});
