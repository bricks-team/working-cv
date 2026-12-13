import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, cn, HelpBubble, IconButton, Popover, SideNavigation, Spinner } from "./src/index";
import { themeSpacing, themeText } from "./src/theme-class-groups";

await test("help bubbles and popovers do not overwrite each other's content component", () => {
  assert.notEqual(HelpBubble.Content, Popover.Content);
});

await test("loading prevents duplicate submission and retains the button name", () => {
  const pending = renderToStaticMarkup(
    <Button loading type="submit">
      Save
    </Button>,
  );
  assert.match(pending, /^<button\b[^>]*\bdisabled=""/);
  assert.match(pending, /aria-busy="true"/);
  assert.match(pending, />Save</);
  const ready = renderToStaticMarkup(<Button type="submit">Save</Button>);
  assert.doesNotMatch(ready, /\sdisabled=""|aria-busy="true"/);
});

await test("layout overrides resolve token and utility spacing in the same axis and breakpoint", () => {
  assert.equal(cn("px-dimension-2-5", "px-0"), "px-0");
  assert.equal(cn("p-dimension-4", "px-0"), "p-dimension-4 px-0");
  assert.equal(
    cn("gap-between-chips sm:gap-dimension-4", "gap-dimension-1"),
    "sm:gap-dimension-4 gap-dimension-1",
  );
  assert.equal(cn("h-control-height-small", "h-auto"), "h-auto");
});

function tokenNames(css, prefix) {
  return [
    ...new Set(
      [...css.matchAll(new RegExp(`--${prefix}-([\\w-]+)(?=\\s*:)`, "g"))].map(([, name]) => name),
    ),
  ]
    .filter((name) => !name.includes("--"))
    .toSorted((left, right) => left.localeCompare(right));
}

await test("tailwind-merge groups include every design token", () => {
  const packageDir = dirname(fileURLToPath(import.meta.url));
  const css = readdirSync(join(packageDir, "tokens"))
    .filter((file) => file.endsWith(".css"))
    .map((file) => readFileSync(join(packageDir, "tokens", file), "utf8"))
    .join("\n");
  const spacing = tokenNames(css, "spacing");
  const text = tokenNames(css, "text");
  assert.deepEqual(
    [...themeSpacing].toSorted((left, right) => left.localeCompare(right)),
    spacing,
    `Add the missing spacing token to themeSpacing in packages/design-system/src/theme-class-groups.ts. tailwind-merge otherwise keeps both utilities, as it did for px-dimension-2-5 before 924848c.`,
  );
  assert.deepEqual(
    [...themeText].toSorted((left, right) => left.localeCompare(right)),
    text,
    "Add the missing text token to themeText in packages/design-system/src/theme-class-groups.ts.",
  );
  for (const name of spacing) {
    assert.equal(
      cn(`p-${name}`, "p-0"),
      "p-0",
      `Register ${name} in themeSpacing so tailwind-merge keeps one padding utility.`,
    );
  }
  for (const name of text) {
    assert.equal(
      cn(`text-${name}`, "text-xs"),
      "text-xs",
      `Register ${name} in themeText so tailwind-merge keeps one text size.`,
    );
  }
});

await test("icon buttons and standalone progress expose accessible names", () => {
  const button = renderToStaticMarkup(<IconButton icon={<svg />} aria-label="Close" />);
  assert.match(button, /^<button\b[^>]*aria-label="Close"/);
  const status = renderToStaticMarkup(<Spinner label="Loading profile" />);
  assert.match(status, /^<output\b[^>]*aria-label="Loading profile"/);
  assert.match(status, /aria-live="polite"/);
});

await test("navigation preserves link targets and identifies only the active page", () => {
  for (const current of [true, false]) {
    const link = renderToStaticMarkup(
      <SideNavigation.Item
        current={current}
        render={<a aria-label="Dashboard" href="/dashboard" />}
      >
        Dashboard
      </SideNavigation.Item>,
    );
    assert.match(link, /^<a\b[^>]*href="\/dashboard"/);
    assert.equal(link.includes('aria-current="page"'), current);
  }
});
