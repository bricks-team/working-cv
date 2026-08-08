import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { researchFiles, validateResearchNote } from "./check-research.mjs";

const completeExternalNote = `# Reference

## Review Record

- Reviewed: 2026-08-02

### Sources

- [Official](https://example.com/docs)

### Adopt

- Observable behavior.

### Do Not Adopt

- Product branding.

### Provenance

- License: Example-1.0

### Local Evidence

- \`packages/example/source.ts\`
`;

const completeInternalNote = `# Repository Decision

### Decision

- Keep the repository-owned behavior.

### Rationale

- It preserves the current product contract.

### Local Evidence

- \`docs/example.md\`
`;

test("accepts an external note with current primary evidence", () => {
  assert.deepEqual(
    validateResearchNote(completeExternalNote, "external", () => true),
    [],
  );
});

test("external notes require review, sources, adoption boundaries, provenance, and evidence", () => {
  const violations = validateResearchNote("# Incomplete\n", "external", () => false);

  assert.deepEqual(
    violations.map((violation) => violation.ruleId),
    [
      "research-review-date",
      "research-sources",
      "research-adopt",
      "research-do-not-adopt",
      "research-provenance",
      "research-local-evidence",
    ],
  );
});

test("accepts an internal decision without an external URL", () => {
  assert.deepEqual(
    validateResearchNote(completeInternalNote, "internal", () => true),
    [],
  );
});

test("internal notes require a decision, rationale, and local evidence", () => {
  const violations = validateResearchNote("# Incomplete\n", "internal", () => false);

  assert.deepEqual(
    violations.map((violation) => violation.ruleId),
    ["research-decision", "research-rationale", "research-local-evidence"],
  );
});

test("rejects external URLs in internal decisions", () => {
  const source = completeInternalNote.replace(
    "It preserves the current product contract.",
    "See https://example.com for background.",
  );

  assert.deepEqual(
    validateResearchNote(source, "internal", () => true),
    [
      {
        message: "Internal research notes must rely on repository evidence, not external URLs",
        ruleId: "research-internal-external-url",
      },
    ],
  );
});

test("reports a missing evidence path with its repository-relative path", () => {
  const source = completeExternalNote.replace(
    "packages/example/source.ts",
    "packages/missing/source.ts",
  );

  assert.deepEqual(
    validateResearchNote(source, "external", () => false),
    [
      {
        message: "Local evidence path does not exist: packages/missing/source.ts",
        ruleId: "research-local-evidence-path",
      },
    ],
  );
});

test("rejects local evidence without an allowed repository-relative path", () => {
  const source = completeInternalNote.replace("`docs/example.md`", "`scripts/example.mjs`");

  assert.deepEqual(
    validateResearchNote(source, "internal", () => true),
    [
      {
        message: "Local Evidence needs a repository-relative path",
        ruleId: "research-local-evidence-path",
      },
    ],
  );
});

test("discovers nested external and internal notes while excluding repository templates", () => {
  const root = mkdtempSync(join(tmpdir(), "working-cv-research-"));

  try {
    execFileSync("git", ["init", "--quiet", root]);
    const files = [
      "research/README.md",
      "research/template.md",
      "research/legacy.md",
      "research/external/design/current.md",
      "research/external/design/deleted.md",
      "research/internal/architecture/decision.md",
    ];
    for (const file of files) {
      mkdirSync(join(root, file, ".."), { recursive: true });
      writeFileSync(join(root, file), "# Fixture\n");
    }
    execFileSync("git", ["-C", root, "add", "research/external/design/deleted.md"]);
    rmSync(join(root, "research/external/design/deleted.md"));

    assert.deepEqual(researchFiles(root), [
      "research/external/design/current.md",
      "research/internal/architecture/decision.md",
    ]);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});
