import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(webRoot, "public");
const logo = await readFile(resolve(webRoot, "brand/w-cv.svg"), "utf8");
const favicon = logo;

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
    * { box-sizing: border-box; }
    html, body { width: 100%; height: 100%; margin: 0; }
    body { display: grid; place-items: center; background: #f5f5f2; }
    svg { width: 176px; height: 176px; }
  </style>
  ${logo}`,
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
