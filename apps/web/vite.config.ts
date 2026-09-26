import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => {
  const paraglideDirectory = command === "serve" ? "./.artifacts/paraglide-dev" : "./src/paraglide";
  return {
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
                    name: "react-runtime",
                    test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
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
        outdir: paraglideDirectory,
        strategy: ["cookie", "custom-browser-language", "preferredLanguage", "baseLocale"],
      }),
      tanstackStart(),
      react(),
    ],
    resolve: {
      alias: [
        { find: "~/paraglide", replacement: resolve(import.meta.dirname, paraglideDirectory) },
        { find: "~", replacement: resolve(import.meta.dirname, "src") },
      ],
      dedupe: ["react", "react-dom"],
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
    },
  };
});
