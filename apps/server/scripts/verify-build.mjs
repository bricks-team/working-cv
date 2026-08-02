import { existsSync, readdirSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(serverRoot, "dist");
const hasWorkerEntry =
  existsSync(dist) && readdirSync(dist).some((file) => extname(file) === ".js");

if (!hasWorkerEntry) {
  throw new Error("Cloudflare server build did not produce a Worker entry");
}
