import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { isIgnored } from "./check-no-excuse.mjs";

test("reports repository-specific source and document violations", () => {
  const root = mkdtempSync(path.join(tmpdir(), "working-cv-source-quality-"));
  try {
    execFileSync("git", ["init", "--quiet", root]);
    writeFileSync(path.join(root, "note.md"), "문장 \u2014 설명\n");
    writeFileSync(path.join(root, "style.css"), ".title { font-weight: 700; }\n");
    writeFileSync(
      path.join(root, "source.ts"),
      "enum State { Ready }\nconst value = 1 as unknown;\n",
    );
    const result = spawnSync(process.execPath, [path.resolve("scripts/check-no-excuse.mjs")], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(result.status, 1);
    for (const rule of [
      "no-em-dash-in-docs",
      "max-font-weight-600",
      "no-enum",
      "no-unknown-assertion",
    ]) {
      assert.ok(result.stderr.includes(`[${rule}]`), result.stderr);
    }
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});

test("excludes generated contracts without skipping ordinary source paths", () => {
  for (const file of [
    "apps/web/src/__generated__/query.ts",
    "apps/web/src/routeTree.gen.ts",
    "apps/server/schema.graphql",
    "apps/server/drizzle/meta/0000_snapshot.json",
  ]) {
    assert.equal(isIgnored(file), true);
  }
  for (const file of [
    "docs/meta/note.md",
    "docs/contracts/schema.graphql",
    "apps/web/src/router.tsx",
  ]) {
    assert.equal(isIgnored(file), false);
  }
});
