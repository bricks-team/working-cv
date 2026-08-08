import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const indexHtml = readFileSync(resolve(webRoot, "index.html"), "utf8");
const publicDir = resolve(webRoot, "public");

function readPngSize(name: string) {
  const image = readFileSync(resolve(publicDir, name));
  return { height: image.readUInt32BE(20), width: image.readUInt32BE(16) };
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
    ]) {
      expect(existsSync(resolve(publicDir, name))).toBe(true);
    }
  });

  it("declares favicon and social preview tags in index.html", () => {
    for (const snippet of [
      'href="/favicon.svg"',
      'href="/favicon.ico"',
      'rel="apple-touch-icon"',
      'property="og:image"',
      "https://www.working.cv/og-image.png",
      'name="twitter:card"',
      'content="summary_large_image"',
      'content="Create and share a clear, professional CV with working.cv."',
      'content="WORKING.CV"',
      'rel="canonical"',
    ]) {
      expect(indexHtml).toContain(snippet);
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

    const faviconIco = readFileSync(resolve(publicDir, "favicon.ico"));
    expect(faviconIco.readUInt16LE(4)).toBe(2);
  });
});
