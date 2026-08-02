import { existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const worker = resolve(webRoot, "src/worker.ts");
const assets = resolve(webRoot, "dist");

if (
  !(
    existsSync(worker) &&
    existsSync(assets) &&
    existsSync(resolve(assets, "index.html")) &&
    readdirSync(assets).length
  )
) {
  throw new Error("Cloudflare web build did not produce worker source and dist assets");
}
