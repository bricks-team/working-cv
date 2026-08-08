import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(webRoot, "public");
const wordmark = await readFile(resolve(webRoot, "brand/w-cv.svg"), "utf8");
const paths = wordmark.match(/<path\b[^>]*\/>/g) ?? [];

if (paths.length !== 4) {
  throw new Error(`Expected four wordmark paths, received ${paths.length}`);
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 394 394" role="img" aria-label="W.CV">
  <rect width="394" height="394" rx="72" fill="#ffffff"/>
  <g transform="translate(30 82)">${paths.at(-1)}</g>
</svg>
`;

await writeFile(resolve(publicDir, "favicon.svg"), favicon);

const browser = await chromium.launch();
const page = await browser.newPage();

async function render(markup, width, height, outputPath) {
  await page.setViewportSize({ height, width });
  await page.setContent(markup);
  await page.screenshot({ path: outputPath });
}

async function renderFavicon(size, outputPath) {
  await render(
    `<style>html,body,svg{display:block;width:100%;height:100%;margin:0}</style>${favicon}`,
    size,
    size,
    outputPath,
  );
}

const favicon16Path = resolve(publicDir, "favicon-16x16.png");
const favicon32Path = resolve(publicDir, "favicon-32x32.png");
const appleTouchIconPath = resolve(publicDir, "apple-touch-icon.png");

await renderFavicon(16, favicon16Path);
await renderFavicon(32, favicon32Path);
await renderFavicon(180, appleTouchIconPath);

await render(
  `<!doctype html>
  <style>
    html, body { width: 100%; height: 100%; margin: 0; }
    body {
      display: grid;
      place-items: center;
      background: #ffffff;
    }
    svg { width: 560px; height: auto; }
  </style>
  ${wordmark}`,
  1200,
  630,
  resolve(publicDir, "og-image.png"),
);

await browser.close();

const favicon16 = await readFile(favicon16Path);
const favicon32 = await readFile(favicon32Path);
const entries = [
  { image: favicon16, size: 16 },
  { image: favicon32, size: 32 },
];
const header = Buffer.alloc(6 + entries.length * 16);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(entries.length, 4);
let offset = header.length;

entries.forEach(({ image, size }, index) => {
  const entryOffset = 6 + index * 16;
  header.writeUInt8(size, entryOffset);
  header.writeUInt8(size, entryOffset + 1);
  header.writeUInt8(0, entryOffset + 2);
  header.writeUInt8(0, entryOffset + 3);
  header.writeUInt16LE(1, entryOffset + 4);
  header.writeUInt16LE(32, entryOffset + 6);
  header.writeUInt32LE(image.length, entryOffset + 8);
  header.writeUInt32LE(offset, entryOffset + 12);
  offset += image.length;
});

await writeFile(
  resolve(publicDir, "favicon.ico"),
  Buffer.concat([header, ...entries.map(({ image }) => image)]),
);
