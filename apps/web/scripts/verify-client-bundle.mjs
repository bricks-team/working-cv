import { readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";

const assetsDirectory = resolve(import.meta.dirname, "../dist/client/assets");
const defaultMaxJavaScriptBytes = 400 * 1024;
const deferredFeatureBudgets = [{ pattern: /^export-cv-pdf-.*\.js$/, maxBytes: 1_500 * 1024 }];
const assets = await readdir(assetsDirectory);
const sizes = await Promise.all(
  assets
    .filter((asset) => asset.endsWith(".js"))
    .map(async (asset) => ({ asset, size: (await stat(resolve(assetsDirectory, asset))).size })),
);
const oversized = sizes.filter(({ asset, size }) => {
  const featureBudget = deferredFeatureBudgets.find(({ pattern }) => pattern.test(asset));
  return size > (featureBudget?.maxBytes ?? defaultMaxJavaScriptBytes);
});

if (oversized.length > 0) {
  const details = oversized
    .map(({ asset, size }) => `${asset}: ${(size / 1024).toFixed(1)} KiB`)
    .join("\n");
  throw new Error(`Client JavaScript chunks exceed their budgets:\n${details}`);
}

console.log("Client JavaScript chunks are within their budgets.");
