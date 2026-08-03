import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const worker = resolve(webRoot, "src/worker.ts");
const assets = resolve(webRoot, "dist");
const requiredAssets = [
  "index.html",
  "favicon.ico",
  "favicon.svg",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "apple-touch-icon.png",
  "og-image.png",
];

if (!(existsSync(worker) && existsSync(assets) && readdirSync(assets).length)) {
  throw new Error("Cloudflare web build did not produce worker source and dist assets");
}

const missing = requiredAssets.filter((name) => !existsSync(resolve(assets, name)));
if (missing.length > 0) {
  throw new Error(`Cloudflare web build is missing brand assets: ${missing.join(", ")}`);
}

const html = readFileSync(resolve(assets, "index.html"), "utf8");
const requiredHtmlSnippets = [
  'rel="icon"',
  'href="/favicon.svg"',
  'rel="apple-touch-icon"',
  'property="og:image"',
  "https://www.working.cv/og-image.png",
  'name="twitter:card"',
];

const absentSnippets = requiredHtmlSnippets.filter((snippet) => !html.includes(snippet));
if (absentSnippets.length > 0) {
  throw new Error(
    `Cloudflare web build index.html is missing metadata: ${absentSnippets.join(", ")}`,
  );
}
