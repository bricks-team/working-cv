import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (name: string) => readFileSync(resolve(import.meta.dirname, name), "utf8");
const keys = (css: string) => [...new Set(css.match(/--[\w-]+(?=\s*:)/g) ?? [])].sort();

describe("design token contract", () => {
  it("uses Pretendard Variable as the primary sans-serif family", () => {
    const family = read("scale.css").match(/--font-family-sans:\s*([^;]+);/)?.[1];

    expect(family?.replace(/\s+/g, " ")).toMatch(
      /^"Pretendard Variable", Pretendard, ui-sans-serif/,
    );
  });

  it("defines the complete dimension scale", () => {
    const scale = keys(read("scale.css"));
    for (const step of [
      "0-5",
      "1",
      "1-5",
      "2",
      "2-5",
      "3",
      "3-5",
      "4",
      "4-5",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "11",
      "12",
      "13",
      "14",
      "16",
    ]) {
      expect(scale).toContain(`--dimension-${step}`);
    }
  });

  it("defines a continuous six-step control height scale", () => {
    for (const theme of [read("semantic.css"), read("dark.css")]) {
      expect(theme).toContain("--control-height-xsmall: var(--dimension-7)");
      expect(theme).toContain("--control-height-small: var(--dimension-8)");
      expect(theme).toContain("--control-height-medium: var(--dimension-9)");
      expect(theme).toContain("--control-height-large: var(--dimension-10)");
      expect(theme).toContain("--control-height-xlarge: var(--dimension-11)");
      expect(theme).toContain("--control-height-xxlarge: var(--dimension-12)");
    }
  });

  it("uses a comfortable global gutter and exposes the active color scheme", () => {
    const semantic = read("semantic.css");
    const dark = read("dark.css");

    expect(semantic).toContain("--spacing-global-gutter: var(--dimension-6)");
    expect(semantic).toContain(":root {\n  color-scheme: light;");
    expect(dark).toContain("color-scheme: dark;");
  });

  it("defines a decorative motion duration for continuous indicators", () => {
    expect(read("scale.css")).toContain("--duration-decorative: 750ms");
    expect(read("scale.css")).toContain("--duration-decorative-slow: 1500ms");
    for (const theme of [read("semantic.css"), read("dark.css")]) {
      expect(theme).toContain("--motion-duration-decorative: var(--duration-decorative)");
      expect(theme).toContain("--motion-duration-decorative-slow: var(--duration-decorative-slow)");
    }
  });

  it("caps every bold typography token at weight 600", () => {
    const scale = read("scale.css");

    expect(scale).toContain("--font-weight-regular: 400");
    expect(scale).toContain("--font-weight-medium: 500");
    expect(scale).toContain("--font-weight-semibold: 600");
    expect(scale).toContain("--font-weight-bold: 600");
    expect(scale).not.toMatch(/--font-weight-[\w-]+:\s*(?:[7-9]00|[1-9]\d{3,})/);
  });

  it("keeps light and dark semantic keys in parity", () => {
    expect(keys(read("dark.css"))).toEqual(keys(read("semantic.css")));
  });

  it("preserves the current primary source value", () => {
    const scale = read("scale.css");

    expect(scale).toContain("--color-brand-500: oklch(0.2044 0 none)");
    expect(scale).toContain("--color-neutral-1000: oklch(0.1 0 none)");
  });

  it("defines the design-system side navigation widths", () => {
    const semantic = read("semantic.css");

    expect(semantic).toContain("--side-navigation-width-collapsed: var(--dimension-14)");
    expect(semantic).toContain("--side-navigation-width-expanded: 240px");
    expect(semantic).toContain("--side-navigation-item-radius: var(--radius-navigation-item)");
    expect(semantic).toContain("--side-navigation-trigger-radius: var(--radius-control-small)");
    expect(semantic).toContain("--z-index-dialog-layer-step: 10");
  });

  it("defines the raised primitive and semantic radius contract", () => {
    const scale = read("scale.css");

    expect(scale).toContain("--radius-small: 8px");
    expect(scale).toContain("--radius-medium: 10px");
    expect(scale).toContain("--radius-large: 16px");

    for (const theme of [read("semantic.css"), read("dark.css")]) {
      expect(theme).toContain("--radius-control-small: var(--radius-small)");
      expect(theme).toContain("--radius-control: var(--radius-medium)");
      expect(theme).toContain("--radius-container: var(--radius-large)");
      expect(theme).toContain("--radius-overlay: var(--radius-large)");
      expect(theme).toContain("--radius-item: var(--radius-medium)");
      expect(theme).toContain("--radius-navigation-item: var(--radius-medium)");
      expect(theme).toContain("--radius-pill: var(--radius-full)");
    }
  });

  it("defines design-system interaction colors for controls and navigation", () => {
    const semantic = read("semantic.css");

    for (const token of [
      "--background-side-navigation",
      "--background-side-navigation-scrollbar",
      "--background-disabled",
      "--background-switch-track-hover",
      "--background-switch-track-pressed",
      "--background-neutral-inverted",
      "--background-neutral-weak",
      "--background-transparent-hover",
      "--background-transparent-pressed",
      "--background-transparent-selected",
      "--foreground-disabled",
      "--foreground-neutral-inverted",
      "--foreground-success",
      "--stroke-neutral-contrast",
      "--stroke-neutral-muted",
      "--stroke-neutral-weak",
    ]) {
      expect(semantic).toContain(token);
    }
  });

  it("exports every transparent interaction role to utility classes", () => {
    const theme = read("theme.css");

    for (const role of ["hover", "pressed", "selected", "selected-pressed"]) {
      expect(theme).toContain(
        `--color-background-transparent-${role}: var(--background-transparent-${role})`,
      );
    }
  });

  it("defines and exports semantic badge tones in light and dark themes", () => {
    const semantic = read("semantic.css");
    const dark = read("dark.css");
    const theme = read("theme.css");

    for (const token of [
      "--background-brand-subtle",
      "--background-info",
      "--background-success",
      "--background-success-subtle",
      "--background-warning",
      "--foreground-on-info",
      "--foreground-on-success",
      "--foreground-on-warning",
      "--stroke-success",
    ]) {
      expect(semantic).toContain(token);
      expect(dark).toContain(token);
      expect(theme).toContain(`--color-${token.slice(2)}: var(${token})`);
    }
  });

  it("exports non-color semantic tokens to native Tailwind utilities", () => {
    const theme = read("theme.css");

    for (const alias of [
      "--spacing-dimension-2: var(--dimension-2)",
      "--spacing-dimension-13: var(--dimension-13)",
      "--spacing-control-height-medium: var(--control-height-medium)",
      "--spacing-side-navigation-width-expanded: var(--side-navigation-width-expanded)",
      "--ease-easing-standard: var(--easing-standard)",
      "--shadow-elevation-overlay: var(--elevation-overlay)",
    ]) {
      expect(theme).toContain(alias);
    }
  });

  it("keeps navigation hover and selection strengths distinct", () => {
    const semantic = read("semantic.css");
    const dark = read("dark.css");

    expect(semantic).toContain("--background-transparent-hover: #00000007");
    expect(semantic).toContain("--background-transparent-pressed: #0000000c");
    expect(semantic).toContain("--background-transparent-selected: #0000000c");
    expect(semantic).toContain("--background-transparent-selected-pressed: #00000010");
    expect(dark).toContain("--background-transparent-hover: #ffffff0d");
    expect(dark).toContain("--background-transparent-pressed: #ffffff17");
    expect(dark).toContain("--background-transparent-selected: #ffffff17");
    expect(dark).toContain("--background-transparent-selected-pressed: #ffffff20");
  });

  it("keeps dark feedback surfaces muted and tone-identifiable", () => {
    const dark = read("dark.css").replace(/\s+/g, " ");

    expect(dark).toContain(
      "--background-info-subtle: color-mix( in oklch, var(--color-info-500) 18%, var(--color-neutral-1000) )",
    );
    expect(dark).toContain(
      "--background-warning-subtle: color-mix( in oklch, var(--color-warning-500) 18%, var(--color-neutral-1000) )",
    );
    expect(dark).toContain(
      "--background-critical-subtle: color-mix( in oklch, var(--color-critical-500) 18%, var(--color-neutral-1000) )",
    );
  });

  it("keeps dark surfaces and borders on distinct steps", () => {
    const dark = read("dark.css");
    const darkCompact = dark.replace(/\s+/g, "");

    expect(dark).toContain("--background-layer: var(--color-neutral-1000)");
    expect(dark).toContain("--background-layer-elevated: var(--color-neutral-950)");
    expect(dark).toContain("--background-neutral: var(--color-neutral-900)");
    expect(dark).toContain("--background-neutral-weak: var(--color-neutral-900)");
    expect(dark).toContain("--background-side-navigation: var(--color-neutral-950)");
    expect(darkCompact).toContain(
      "--stroke-neutral:color-mix(inoklch,var(--color-neutral-900)65%,var(--color-neutral-800))",
    );
    expect(darkCompact).toContain(
      "--stroke-neutral-muted:color-mix(inoklch,var(--color-neutral-900)65%,var(--color-neutral-800))",
    );
    expect(dark).toContain("--stroke-neutral-weak: var(--color-neutral-900)");
    expect(dark).toContain("--stroke-control: var(--color-neutral-800)");
    expect(dark).toContain("--stroke-strong: var(--color-neutral-700)");
  });
});
