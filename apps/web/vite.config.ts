import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import { parseWebEnv } from "./src/constants/env-schema.ts";

export default defineConfig(({ command, mode }) => {
  parseWebEnv(loadEnv(mode, import.meta.dirname, "VITE_"));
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
                  {
                    name: "schema-runtime",
                    test: /node_modules[\\/]zod[\\/]/,
                  },
                  {
                    name: "ui-primitives",
                    test: /node_modules[\\/](?:@base-ui|@floating-ui)[\\/]/,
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
        strategy: ["custom-browser-language", "cookie", "preferredLanguage", "baseLocale"],
      }),
      tanstackStart({
        router: {
          codeSplittingOptions: {
            splitBehavior: ({ routeId }) =>
              routeId === "/_workspace/dashboard" ? [["pendingComponent"]] : undefined,
          },
        },
      }),
      react({ exclude: [/node_modules/, /\/render-cv-pdf\.tsx$/] }),
    ],
    resolve: {
      alias: [
        {
          find: "decode-named-character-reference",
          replacement: fileURLToPath(import.meta.resolve("decode-named-character-reference")),
        },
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
