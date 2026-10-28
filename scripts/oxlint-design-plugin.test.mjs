import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const plugin = fileURLToPath(new URL("./oxlint-design-plugin.mjs", import.meta.url));
const oxlint = fileURLToPath(new URL("../node_modules/oxlint/bin/oxlint", import.meta.url));

function lint(t, source, workspace = "apps/web") {
  const directory = mkdtempSync(path.join(tmpdir(), "working-cv-design-lint-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const sourceDirectory = path.join(directory, workspace, "src");
  mkdirSync(sourceDirectory, { recursive: true });
  const file = path.join(sourceDirectory, "example.tsx");
  writeFileSync(file, source);
  const config = path.join(directory, ".oxlintrc.json");
  writeFileSync(
    config,
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [plugin],
      rules: {
        "design/semantic-utilities": "error",
        "design/reduced-press-motion": "error",
        "design/layout-prop-conflicts": "error",
      },
    }),
  );
  const result = spawnSync(
    process.execPath,
    [oxlint, "--config", config, "--format", "json", file],
    {
      cwd: directory,
      encoding: "utf8",
    },
  );
  assert.ok(result.status === 0 || result.status === 1, result.stderr || result.stdout);
  return { status: result.status, diagnostics: JSON.parse(result.stdout).diagnostics };
}

describe("design rules through Oxlint", () => {
  it("rejects display utilities hidden by layout components", (t) => {
    const result = lint(
      t,
      `
      import { Flex, HStack } from "@working-cv/design-system";
      const Card = () => <><Flex inline className="flex" /><HStack className="hidden md:grid" /></>;
    `,
    );
    assert.equal(result.status, 1);
    assert.equal(result.diagnostics.length, 3);
    assert.ok(
      result.diagnostics.every((diagnostic) => diagnostic.code === "design(layout-prop-conflicts)"),
    );
  });

  it("ignores class helpers in non-class attributes and variables", (t) => {
    const result = lint(
      t,
      `
      const title = cn("text-md");
      const description = twMerge("bg-background");
      const Card = () => <div title={clsx("rounded-full")} aria-label={cn("text-md")} />;
    `,
    );
    assert.equal(result.status, 0);
  });

  it("checks nested class helpers in attributes, properties, variables, and recipe functions", (t) => {
    const result = lint(
      t,
      `
      const panelClassName = cn(clsx("text-md"));
      const props = { className: twMerge("bg-background") };
      function buttonRecipe() { return cn("rounded-full"); }
      const Card = () => <div className={cn("text-foreground-neutral-subtle")} />;
    `,
    );
    assert.equal(result.status, 1);
    assert.equal(result.diagnostics.length, 4);
  });

  it("rejects classes hidden by fixed stack direction and explicit layout props", (t) => {
    const result = lint(
      t,
      `
      import { HStack as Row, Flex } from "@working-cv/design-system";
      const Card = () => <><Row className="flex-col sm:flex-row" /><Flex align="start" className="md:items-center" /></>;
    `,
    );
    assert.equal(result.status, 1);
    assert.equal(result.diagnostics.length, 3);
    assert.ok(
      result.diagnostics.every((diagnostic) => diagnostic.code === "design(layout-prop-conflicts)"),
    );
  });

  it("allows responsive Flex layouts, descendant styles, and unrelated components", (t) => {
    const result = lint(
      t,
      `
      import { Flex, HStack } from "@working-cv/design-system";
      import { VStack } from "another-library";
      const Card = () => <><Flex gap="x2" className="flex-col sm:flex-row items-stretch sm:items-center" /><HStack className="[&>span]:flex-col" /><VStack className="flex-row" /></>;
    `,
    );
    assert.equal(result.status, 0);
  });

  it("reports missing tokens and source locations in JSX, recipes, and templates", (t) => {
    const result = lint(
      t,
      `
      const panelClassName = "rounded-control-medium text-foreground-neutral-subtle";
      const Card = () => <div className={\`py-dimension-20 focus-visible:outline-focus bg-background/50\`} />;
    `,
    );
    assert.equal(result.status, 1);
    assert.equal(result.diagnostics.length, 5);
    assert.ok(result.diagnostics.every((diagnostic) => diagnostic.labels[0].span.line > 0));
    assert.ok(
      result.diagnostics.every((diagnostic) => diagnostic.code === "design(semantic-utilities)"),
    );
  });

  it("allows semantic tokens, variants, arbitrary geometry, and zero-duration resets", (t) => {
    const result = lint(
      t,
      `
      const Card = () => <div className="rounded-none rounded-t-control bg-surface/95 text-body motion-reduce:duration-0 duration-fast [@media(hover:hover)]:hover:bg-background-neutral w-[calc(100%-1rem)] focus-visible:ring-[length:var(--focus-ring-width)]" />;
    `,
    );
    assert.equal(result.status, 0);
    assert.deepEqual(result.diagnostics, []);
  });

  it("rejects app-only aliases inside shared components", (t) => {
    const result = lint(
      t,
      `const Card = () => <div className="bg-surface-subtle" />;`,
      "packages/design-system",
    );
    assert.equal(result.status, 1);
    assert.match(result.diagnostics[0].message, /--color-surface-subtle/);
  });

  it("does not interpret comments, prose, or variant conditions as class names", (t) => {
    const result = lint(
      t,
      `
      // rounded-full is an example, not an authored class.
      const message = "Use text-md or rounded-full";
      type Shape = "rounded";
      const Card = ({ shape }: {shape: Shape}) => <div title="rounded-full" className={cn(shape === "rounded" && "rounded-pill")} />;
    `,
    );
    assert.equal(result.status, 0);
  });

  it("requires reduced-motion guards for press transforms but permits static resets", (t) => {
    const result = lint(
      t,
      `
      const Button = () => <button className="active:scale-[0.96] data-[pressed]:translate-y-1 active:not-disabled:scale-[0.99] motion-safe:active:scale-[0.96] active:scale-100 motion-safe:data-[pressed]:scale-[0.96] active:bg-background-brand-pressed" />;
    `,
    );
    assert.equal(result.status, 1);
    assert.equal(result.diagnostics.length, 3);
    assert.ok(
      result.diagnostics.every((diagnostic) => diagnostic.code === "design(reduced-press-motion)"),
    );
  });
});
