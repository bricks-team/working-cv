import assert from "node:assert/strict";
import { test } from "node:test";
import { validateResearchNote } from "./check-research.mjs";

const completeNote = `# Reference\n\n## Review Record\n\n- Reviewed: 2026-07-21\n\n### Source\n\n- [Official](https://example.com/docs)\n\n### Adopt\n\n- Observable behavior.\n\n### Do Not Adopt\n\n- Product branding.\n\n### Provenance\n\n- License: Example-1.0\n\n### Local Evidence\n\n- \`packages/example/source.ts\`\n`;

test("accepts a complete research note with existing local evidence", () => {
  assert.deepEqual(
    validateResearchNote(completeNote, () => true),
    [],
  );
});

test("reports missing research metadata and local evidence", () => {
  const violations = validateResearchNote(
    "# Incomplete\n\n### Source\n\n- https://example.com\n",
    () => false,
  );

  assert.deepEqual(
    violations.map((violation) => violation.ruleId),
    [
      "research-review-date",
      "research-adopt",
      "research-do-not-adopt",
      "research-provenance",
      "research-local-evidence",
    ],
  );
});

test("reports local evidence paths that do not exist", () => {
  const source = completeNote.replace("packages/example/source.ts", "packages/missing/source.ts");

  assert.deepEqual(
    validateResearchNote(source, () => false),
    [
      {
        message: "Local evidence path does not exist: packages/missing/source.ts",
        ruleId: "research-local-evidence-path",
      },
    ],
  );
});

test("rejects empty sections and misplaced source URLs", () => {
  const source = `# Reference\n\n- Reviewed: 2026-07-21\n\n### Source\n\n### Adopt\n\n### Do Not Adopt\n\n### Provenance\n\n- https://example.com\n\n### Local Evidence\n\n- prose only\n`;
  const ruleIds = validateResearchNote(source, () => true).map(({ ruleId }) => ruleId);

  assert.deepEqual(ruleIds, [
    "research-adopt",
    "research-do-not-adopt",
    "research-primary-source",
    "research-local-evidence-path",
  ]);
});
