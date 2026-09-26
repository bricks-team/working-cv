import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    pool: "threads",
    projects: [
      {
        resolve: { tsconfigPaths: true },
        test: {
          env: { VITE_SERVER_URL: "http://localhost:8787" },
          environment: "node",
          include: ["src/**/*.test.ts"],
          name: "node",
        },
      },
      {
        plugins: [react()],
        resolve: { tsconfigPaths: true },
        test: {
          env: { VITE_SERVER_URL: "http://localhost:8787" },
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          name: "dom",
          setupFiles: ["./vitest.setup.ts"],
        },
      },
    ],
  },
});
