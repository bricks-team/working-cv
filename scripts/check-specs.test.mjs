import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkSpecs } from "./check-specs.mjs";

test("spec bindings reject duplicate identities, missing clauses, and absent test evidence", () => {
  const root = mkdtempSync(join(tmpdir(), "working-cv-specs-"));
  try {
    mkdirSync(join(root, "specs"));
    writeFileSync(join(root, "specs/behavior.md"), "# Behavior\n\n## Current contract\n");
    writeFileSync(join(root, "source.ts"), "");
    writeFileSync(join(root, "source.test.ts"), "");
    const entry = {
      id: "WEB-001",
      document: "specs/behavior.md",
      clauses: [{ anchor: "current-contract", source: ["source.ts"], tests: ["source.test.ts"] }],
    };
    assert.deepEqual(checkSpecs([entry], root), []);
    assert.match(checkSpecs([entry, entry], root).join("\n"), /duplicate spec ID/);
    const invalid = {
      ...entry,
      clauses: [{ anchor: "old-contract", source: ["missing.ts"], tests: [] }],
    };
    const errors = checkSpecs([invalid], root).join("\n");
    assert.match(errors, /Missing heading/);
    assert.match(errors, /Missing evidence path/);
    assert.match(errors, /Missing tests bindings/);
    assert.match(checkSpecs([], root).join(), /nonempty array/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
