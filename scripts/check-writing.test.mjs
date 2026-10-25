import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  checkComments,
  checkDocumentLinks,
  checkMarkdown,
  checkProse,
  documentOwner,
} from "./check-writing.mjs";

const words = (count) => Array.from({ length: count }, () => "word").join(" ");

test("description and numbered instruction limits have distinct boundaries", () => {
  assert.deepEqual(checkMarkdown(`${words(25)}.`), []);
  assert.match(checkMarkdown(`${words(26)}.`)[0].message, /26 words/);
  assert.deepEqual(checkMarkdown(`1. ${words(20)}.`), []);
  assert.match(checkMarkdown(`1. ${words(21)}.`)[0].message, /limit is 20/);
});

test("soft wraps and inline formatting cannot evade sentence limits", () => {
  assert.match(checkMarkdown(`${words(14)}\n**${words(12)}**.`)[0].message, /26 words/);
  assert.match(checkMarkdown(`| Contract |\n| --- |\n| ${words(26)}. |`)[0].message, /26 words/);
});

test("code, URLs, and quotations retain their technical contents", () => {
  const source = `> ${words(40)}\n\n\`\`\`ts\n${words(40)}\n\`\`\`\n\nUse \`a_long_technical_identifier\` and [the source](https://example.com/long-url).`;
  assert.deepEqual(checkMarkdown(source), []);
});

test("duplicate paragraphs and selected complex phrases fail", () => {
  const paragraph = "The owner must preserve all stored document references.";
  assert.match(checkMarkdown(`${paragraph}\n\n${paragraph}`)[0].message, /Duplicate/);
  assert.match(checkProse("Use this in order to verify data.")[0].message, /complex phrase/);
  assert.match(checkProse("문서를 확인해요.")[0].message, /English/);
});

test("comment syntax excludes strings and preserves compiler and license directives", () => {
  const source = `const text = "// prior to";\n/** @license ${words(40)} */\n// @ts-expect-error ${words(40)}\nconst value = 1;`;
  assert.deepEqual(checkComments(source, "fixture.ts"), []);
  assert.match(
    checkComments(`/** ${words(26)}. */\nconst value = 1;`, "fixture.ts")[0].message,
    /26 words/,
  );
  assert.match(checkComments("/** */\nconst value = 1;", "fixture.ts")[0].message, /empty JSDoc/);
});

test("document ownership fails closed and exclusions state their reasons", () => {
  const policy = {
    owners: [{ pattern: "docs/*.md", owner: "self" }],
    exclusions: [{ pattern: "generated/**", reason: "The compiler owns this text." }],
  };
  assert.deepEqual(documentOwner("docs/guide.md", policy), { owner: "docs/guide.md" });
  assert.equal(documentOwner("other.md", policy), null);
  assert.deepEqual(documentOwner("generated/guide.md", policy), {
    excluded: "The compiler owns this text.",
  });
});

test("local links and heading anchors must resolve", () => {
  const root = mkdtempSync(join(tmpdir(), "working-cv-writing-"));
  try {
    mkdirSync(join(root, "docs"));
    writeFileSync(join(root, "docs/guide.md"), "# Guide\n\n## Current contract\n");
    assert.deepEqual(
      checkDocumentLinks("[Guide](guide.md#current-contract)", "docs/index.md", root),
      [],
    );
    assert.match(
      checkDocumentLinks("[Missing](missing.md)", "docs/index.md", root)[0].message,
      /Missing link/,
    );
    assert.match(
      checkDocumentLinks("[Missing](guide.md#past-contract)", "docs/index.md", root)[0].message,
      /Missing heading/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
