import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
  },
  plugins: [
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
    }),
    tanstackRouter({
      autoCodeSplitting: true,
      routeFileIgnorePattern: "__tests__",
      target: "react",
    }),
    react(),
  ],
  resolve: {
    alias: { "~": resolve(import.meta.dirname, "src") },
    dedupe: ["graphql"],
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
});
