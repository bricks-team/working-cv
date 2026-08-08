import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
    }),
    tanstackStart({ router: { routeFileIgnorePattern: "__tests__" } }),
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
