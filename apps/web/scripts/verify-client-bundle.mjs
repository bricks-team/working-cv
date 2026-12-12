import { readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";

const assetsDirectory = resolve(
  import.meta.dirname,
  "../.cloudflare/output/v1/workers/default/assets/assets",
);
const defaultMaxKiB = 300;
const requiredBudgetsKiB = new Map([
  ["index.js", defaultMaxKiB],
  ["_workspace.lazy.js", 64],
  ["_workspace.dashboard.lazy.js", 320],
  ["dashboard-skeleton.js", 88],
  ["_workspace.insights.lazy.js", 24],
  ["export-cv-pdf.js", defaultMaxKiB],
  ["export-cv-pdf-worker.js", 1_440],
  ["pdf.js", 440],
  ["pdf.worker.min.mjs", 1_280],
]);
const missing = new Set(requiredBudgetsKiB.keys());
const violations = [];

for (const asset of readdirSync(assetsDirectory)) {
  if (!/\.m?js$/.test(asset)) continue;
  const entry = asset.replace(/-[\w-]{8}(?=\.m?js$)/, "");
  missing.delete(entry);
  const maxKiB = requiredBudgetsKiB.get(entry) ?? defaultMaxKiB;
  const { size } = statSync(resolve(assetsDirectory, asset));
  if (size > maxKiB * 1024) {
    violations.push(`${asset}: ${(size / 1024).toFixed(1)} KiB exceeds ${maxKiB} KiB`);
  }
}

for (const entry of missing) violations.push(`Missing required chunk: ${entry}`);
if (violations.length > 0) {
  throw new Error(`Client JavaScript budget checks failed:\n${violations.join("\n")}`);
}

console.log("Client JavaScript chunks are within their budgets.");
