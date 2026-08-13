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
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            codeSplitting: {
              groups: [
                {
                  maxSize: 900 * 1024,
                  name: "dashboard-editor-forms",
                  test: /routes[\\/]dashboard[\\/]-components[\\/](certification|education|position|project)-form\.tsx$/,
                },
              ],
            },
          },
        },
      },
    },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["cookie", "custom-browser-language", "preferredLanguage", "baseLocale"],
    }),
    tanstackStart(),
    react(),
  ],
  optimizeDeps: {
    include: [
      "date-fns/locale/en-US",
      "date-fns/locale/ja",
      "date-fns/locale/ko",
      "date-fns/locale/zh-CN",
      "date-fns/locale/zh-TW",
    ],
  },
  resolve: {
    alias: { "~": resolve(import.meta.dirname, "src") },
    dedupe: ["graphql", "react", "react-dom"],
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
});
