import { readFile, readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";

const assetsDirectory = resolve(import.meta.dirname, "../dist/client/assets");
const defaultMaxJavaScriptBytes = 300 * 1024;
const featureBudgets = [
  { pattern: /^export-cv-pdf-.*\.js$/, maxBytes: 1_440 * 1024 },
  { pattern: /^pdf-.*\.js$/, maxBytes: 440 * 1024 },
  {
    marker: "data-dashboard-ready",
    pattern: /^route-.*\.js$/,
    maxBytes: 320 * 1024,
  },
  {
    marker: "data-dashboard-layout-panel",
    pattern: /^dashboard-skeleton.*\.js$/,
    maxBytes: 88 * 1024,
  },
  { pattern: /^dashboard-shell-.*\.js$/, maxBytes: 64 * 1024 },
  { pattern: /^insights-.*\.js$/, maxBytes: 24 * 1024 },
];
const assets = await readdir(assetsDirectory);
const sizes = await Promise.all(
  assets
    .filter((asset) => asset.endsWith(".js"))
    .map(async (asset) => {
      const path = resolve(assetsDirectory, asset);
      const needsSource = featureBudgets.some(
        ({ marker, pattern }) => marker && pattern.test(asset),
      );
      return {
        asset,
        size: (await stat(path)).size,
        source: needsSource ? await readFile(path, "utf8") : "",
      };
    }),
);
if (sizes.length === 0) {
  throw new Error("Client build did not produce any JavaScript chunks");
}

const oversized = sizes.filter(({ asset, size, source }) => {
  const featureBudget = featureBudgets.find(
    ({ marker, pattern }) => pattern.test(asset) && (!marker || source.includes(marker)),
  );
  return size > (featureBudget?.maxBytes ?? defaultMaxJavaScriptBytes);
});

if (oversized.length > 0) {
  const details = oversized
    .map(({ asset, size }) => `${asset}: ${(size / 1024).toFixed(1)} KiB`)
    .join("\n");
  throw new Error(`Client JavaScript chunks exceed their budgets:\n${details}`);
}

console.log("Client JavaScript chunks are within their budgets.");
