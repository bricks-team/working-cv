import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(webRoot, "public");
const faviconWordmark = await readFile(resolve(webRoot, "brand/w-cv.svg"), "utf8");
const introWordmarkSource = await readFile(
  resolve(webRoot, "../../packages/icon/src/components/working-cv-wordmark.tsx"),
  "utf8",
);
const faviconPaths = faviconWordmark.match(/<path\b[^>]*\/>/g) ?? [];
const introWordmarkPaths = introWordmarkSource.match(/<path\b[^>]*\/>/g) ?? [];

if (faviconPaths.length !== 4) {
  throw new Error(`Expected four favicon paths, received ${faviconPaths.length}`);
}

if (introWordmarkPaths.length !== 10) {
  throw new Error(`Expected ten intro wordmark paths, received ${introWordmarkPaths.length}`);
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 975 975" role="img" aria-label="W.CV">
  <style>
    path { fill: #111111; }
    @media (prefers-color-scheme: dark) { path { fill: #ffffff; } }
  </style>
  <g transform="translate(50 373)">${faviconPaths.join("")}</g>
</svg>
`;

const introWordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 86 9" role="img" aria-label="WORKING.CV" fill="#000000">
  ${introWordmarkPaths.join("\n  ")}
</svg>`;

const siteWordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 86 9" role="img" aria-label="working.cv">
  <style>
    path { fill: #111111; }
    @media (prefers-color-scheme: dark) { path { fill: #ffffff; } }
  </style>
  ${introWordmarkPaths.join("\n  ")}
</svg>
`;

await writeFile(resolve(publicDir, "favicon.svg"), favicon);
await writeFile(resolve(publicDir, "working-cv-wordmark.svg"), siteWordmark);

const favicon16Path = resolve(publicDir, "favicon-16x16.png");
const favicon32Path = resolve(publicDir, "favicon-32x32.png");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();

  async function render(markup, width, height, outputPath, omitBackground = false) {
    await page.setViewportSize({ height, width });
    await page.setContent(markup);
    await page.screenshot({ omitBackground, path: outputPath });
  }

  async function renderFavicon(size, outputPath) {
    await render(
      `<style>html,body,svg{display:block;width:100%;height:100%;margin:0}</style>${favicon}`,
      size,
      size,
      outputPath,
      true,
    );
  }

  await renderFavicon(16, favicon16Path);
  await renderFavicon(32, favicon32Path);
  await renderFavicon(180, resolve(publicDir, "apple-touch-icon.png"));

  await render(
    `<!doctype html>
  <style>
    html, body { width: 100%; height: 100%; margin: 0; }
    body {
      display: grid;
      place-items: center;
      background: #ffffff;
    }
    svg { width: 520px; height: auto; }
  </style>
  ${introWordmark}`,
    1200,
    630,
    resolve(publicDir, "og-image.png"),
  );
} finally {
  await browser.close();
}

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
