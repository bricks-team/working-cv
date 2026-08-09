import { readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";

const assetsDirectory = resolve(import.meta.dirname, "../dist/client/assets");
const maxJavaScriptBytes = 400 * 1024;
const assets = await readdir(assetsDirectory);
const sizes = await Promise.all(
  assets
    .filter((asset) => asset.endsWith(".js"))
    .map(async (asset) => ({ asset, size: (await stat(resolve(assetsDirectory, asset))).size })),
);
const oversized = sizes.filter(({ size }) => size > maxJavaScriptBytes);

if (oversized.length > 0) {
  const details = oversized
    .map(({ asset, size }) => `${asset}: ${(size / 1024).toFixed(1)} KiB`)
    .join("\n");
  throw new Error(`Client JavaScript chunks must stay below 400 KiB:\n${details}`);
}

console.log("Client JavaScript chunks are within the 400 KiB budget.");
