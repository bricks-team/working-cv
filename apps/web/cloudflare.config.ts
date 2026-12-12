import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "working-cv",
    entrypoint: "./src/server.ts",
    workersDev: false,
    previewUrls: false,
    compatibilityDate: "2025-12-01",
    compatibilityFlags: ["nodejs_compat"],
    env: { SERVER_URL: bindings.text("https://api.working.cv") },
    observability: {
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
    },
  },
});
