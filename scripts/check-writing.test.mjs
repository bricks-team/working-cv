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

test("descriptions and commands have distinct limits regardless of list marker", () => {
  assert.deepEqual(checkMarkdown(`${words(25)}.`), []);
  assert.match(checkMarkdown(`${words(26)}.`)[0].message, /26 words/);
  assert.deepEqual(checkMarkdown(`1. ${words(25)}.`), []);
  assert.deepEqual(checkMarkdown(`- Check ${words(19)}.`), []);
  assert.match(checkMarkdown(`- Check ${words(20)}.`)[0].message, /limit is 20/);
  assert.match(checkMarkdown(`1. Check ${words(20)}.`)[0].message, /limit is 20/);
  assert.match(checkMarkdown(`If it fails, check ${words(17)}.`)[0].message, /limit is 20/);
});

test("list introductions and nested items count separately", () => {
  assert.deepEqual(checkMarkdown(`Check ${words(19)}:\n\n- Check ${words(19)}.`), []);
  const [finding] = checkMarkdown(`Check ${words(19)}:\n\n- State.\n  1. Check ${words(20)}.`);
  assert.deepEqual(finding, { line: 4, message: "Sentence has 21 words; limit is 20" });
});

test("versions and initials do not introduce sentence breaks", () => {
  assert.match(
    checkMarkdown(`Check v2.1.3 and J. R. Smith for ${words(14)}.`)[0].message,
    /limit is 20/,
  );
  assert.deepEqual(
    checkMarkdown(`Check v2.1.3 and \`long_identifier_with_symbols\` for ${words(15)}.`),
    [],
  );
});

test("full documents have one H1 and fragment templates start at H2", () => {
  assert.deepEqual(checkMarkdown("# Guide\n\n## Section\n\n### Detail", { headingRoot: 1 }), []);
  assert.match(
    checkMarkdown("# Guide\n\n### Detail", { headingRoot: 1 })[0].message,
    /skips level 2/,
  );
  assert.match(
    checkMarkdown("# Guide\n\n# Other", { headingRoot: 1 })[0].message,
    /one document title/,
  );
  assert.deepEqual(checkMarkdown("## Outcome\n\n## Verification", { headingRoot: 2 }), []);
});

test("template instructions are checked without inspecting HTML syntax or machine markers", () => {
  const comment = `<!-- Check ${words(20)}. -->`;
  assert.match(checkMarkdown(comment, { template: true })[0].message, /limit is 20/);
  assert.deepEqual(checkMarkdown(comment), []);
  assert.deepEqual(
    checkMarkdown(`<!-- prettier-ignore ${words(30)} -->\n\n<div title="${words(30)}">`, {
      template: true,
    }),
    [],
  );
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
  assert.deepEqual(
    checkMarkdown(
      "Run `yarn dev` before you test all routes.\n\nRun `yarn build` before you test all routes.",
    ),
    [],
  );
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
    writeFileSync(
      join(root, "docs/guide.md"),
      "# Guide\n\n## Current contract\n\n## Run `yarn dev`\n\n## Run `yarn dev`\n\n## 설명\n",
    );
    assert.deepEqual(
      checkDocumentLinks("[Guide](guide.md#current-contract)", "docs/index.md", root),
      [],
    );
    assert.deepEqual(
      checkDocumentLinks(
        "[Run](guide.md#run-yarn-dev-1) [Locale](guide.md#%EC%84%A4%EB%AA%85)",
        "docs/index.md",
        root,
      ),
      [],
    );
    assert.deepEqual(
      checkDocumentLinks(
        "## Current contract\n\n[Same page](#current-contract)",
        "docs/guide.md",
        root,
      ),
      [],
    );
    assert.match(
      checkDocumentLinks("\n\n[Malformed](guide.md#%zz)", "docs/index.md", root)[0].message,
      /Invalid link encoding/,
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
