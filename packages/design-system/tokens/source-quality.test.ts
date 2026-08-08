import { readdirSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(import.meta.dirname, "../../..");
const designSystemRoot = resolve(repositoryRoot, "packages/design-system/src");
const radiusSourceRoots = [
  designSystemRoot,
  resolve(repositoryRoot, "apps/web/src"),
  resolve(repositoryRoot, "docs/storybook/stories"),
];

const readSourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "__tests__" || entry.name.includes(".test.")) {
      return [];
    }

    const entryPath = resolve(directory, entry.name);

    if (entry.isDirectory()) {
      return readSourceFiles(entryPath);
    }

    return [".css", ".ts", ".tsx"].includes(extname(entry.name))
      ? [readFileSync(entryPath, "utf8")]
      : [];
  });

const componentSource = readSourceFiles(designSystemRoot).join("\n");
const radiusSource = radiusSourceRoots.flatMap(readSourceFiles).join("\n");
const tokenSource = ["scale.css", "semantic.css", "dark.css", "theme.css"]
  .map((name) => readFileSync(resolve(import.meta.dirname, name), "utf8"))
  .join("\n");

describe("component source quality", () => {
  it("contains no raw product colors in component source", () => {
    expect(componentSource).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)\(/i);
  });

  it("contains no raw radius or duration literals in component source", () => {
    expect(radiusSource).not.toMatch(/rounded-\[[\d.]+px\]|duration-\[[\d.]+ms\]/);
  });

  it("uses semantic tokens for every authored radius", () => {
    expect(radiusSource).not.toMatch(/rounded-(?:sm|md|lg|xl|2xl|full)\b/);
    expect(radiusSource).not.toMatch(/--radius-(?:small|medium|large|full)\b/);
    for (const declaration of radiusSource.match(/border-radius:[^;]+;/g) ?? []) {
      expect(declaration).toMatch(
        /^border-radius: var\(--radius-(?:control|control-small|container|overlay|item|navigation-item|pill|none)\);$/,
      );
    }
  });

  it("uses native utilities for tokens with first-class Tailwind namespaces", () => {
    expect(radiusSource).not.toMatch(
      /(?:rounded|z|duration|shadow)-\[var\(--(?:radius|z-index|duration|shadow)-[^)]+\)\]/,
    );
  });

  it("references only declared design tokens", () => {
    const declared = new Set(tokenSource.match(/--[\w-]+(?=\s*:)/g) ?? []);
    const componentLocal = new Set(componentSource.match(/--[\w-]+(?=\s*:)/g) ?? []);
    const referenced = new Set(componentSource.match(/(?<=var\()--[\w-]+(?=\))/g) ?? []);
    const externalRuntimeTokens = new Set([
      "--anchor-width",
      "--anchor-height",
      "--available-width",
      "--available-height",
      "--transform-origin",
      "--spinner-duration",
      "--toast-index",
      "--toast-offset-y",
      "--toast-swipe-movement-x",
      "--toast-swipe-movement-y",
    ]);

    expect(
      [...referenced].filter(
        (token) =>
          !declared.has(token) && !componentLocal.has(token) && !externalRuntimeTokens.has(token),
      ),
    ).toEqual([]);
  });
});
