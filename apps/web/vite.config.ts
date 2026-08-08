import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { getThemeBootstrapScript } from "./src/lib/theme.ts";

function themeBootstrapPlugin(): Plugin {
  return {
    name: "working-cv-theme-bootstrap",
    transformIndexHtml(html) {
      const bootstrap = [
        `<script>${getThemeBootstrapScript()}</script>`,
        '<style>html{background-color:#fff;color-scheme:light}html[data-theme="dark"]{background-color:oklch(0.1 0 none);color-scheme:dark}</style>',
      ].join("");
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${bootstrap}`);
    },
  };
}

export default defineConfig({
  build: {
    outDir: "dist",
  },
  plugins: [
    themeBootstrapPlugin(),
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
