import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const indexHtml = readFileSync(resolve(webRoot, "index.html"), "utf8");
const publicDir = resolve(webRoot, "public");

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
      'rel="canonical"',
    ]) {
      expect(indexHtml).toContain(snippet);
    }
  });
});
