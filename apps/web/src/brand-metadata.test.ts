import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createRootHead } from "~/routes/__root";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = resolve(webRoot, "public");

function readPngSize(name: string) {
  const image = readFileSync(resolve(publicDir, name));
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  return { height: view.getUint32(20), width: view.getUint32(16) };
}

describe("web brand metadata", () => {
  it("ships favicon and open-graph assets in public/", () => {
    for (const name of [
      "favicon.ico",
      "favicon.svg",
      "favicon-16x16.png",
      "favicon-32x32.png",
      "apple-touch-icon.png",
      "og-image.png",
      "working-cv-wordmark.svg",
    ]) {
      expect(existsSync(resolve(publicDir, name))).toBe(true);
    }
  });

  it("declares favicon and social preview tags in the server-rendered head", () => {
    const head = JSON.stringify(createRootHead());
    for (const snippet of [
      "/favicon.svg",
      "/favicon.ico",
      "apple-touch-icon",
      "og:image",
      "https://www.working.cv/og-image.png",
      "twitter:card",
      "summary_large_image",
      "WORKING.CV",
    ]) {
      expect(head).toContain(snippet);
    }
  });

  it("keeps generated brand assets aligned with their declared dimensions", () => {
    expect(readPngSize("favicon-16x16.png")).toEqual({ height: 16, width: 16 });
    expect(readPngSize("favicon-32x32.png")).toEqual({ height: 32, width: 32 });
    expect(readPngSize("apple-touch-icon.png")).toEqual({ height: 180, width: 180 });
    expect(readPngSize("og-image.png")).toEqual({ height: 630, width: 1200 });

    const faviconSvg = readFileSync(resolve(publicDir, "favicon.svg"), "utf8");
    expect(faviconSvg).toContain('viewBox="0 0 975 975"');
    expect(faviconSvg).toContain('aria-label="W.CV"');
    expect(faviconSvg).toContain("prefers-color-scheme: dark");
    expect(faviconSvg).toContain("fill: #ffffff");
    expect(faviconSvg).not.toContain("<rect");
    expect(faviconSvg).not.toContain("<text");

    const wordmarkSvg = readFileSync(resolve(publicDir, "working-cv-wordmark.svg"), "utf8");
    expect(wordmarkSvg).toContain('viewBox="0 0 86 9"');
    expect(wordmarkSvg).toContain('aria-label="working.cv"');
    expect(wordmarkSvg).toContain("prefers-color-scheme: dark");
    expect(wordmarkSvg.match(/<path\b/g)).toHaveLength(10);
    expect(wordmarkSvg).not.toContain("<text");

    const faviconIco = readFileSync(resolve(publicDir, "favicon.ico"));
    const faviconView = new DataView(
      faviconIco.buffer,
      faviconIco.byteOffset,
      faviconIco.byteLength,
    );
    expect(faviconView.getUint16(4, true)).toBe(2);
  });
});
