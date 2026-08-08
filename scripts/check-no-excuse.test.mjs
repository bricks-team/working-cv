import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { isIgnored } from "./check-no-excuse.mjs";

const fixtureDirectory = "packages/design-system/src/repository-quality-fixtures";
const externalIdentifier = ["se", "ed"].join("");
const legacyPackage = ["@working-cv", "ui"].join("/");
const legacyPath = ["packages", "ui"].join("/");
const fixtures = new Map([
  [`${fixtureDirectory}/legacy-package.ts`, `export { Button } from "${legacyPackage}";\n`],
  [`${fixtureDirectory}/legacy-path.ts`, `export const legacyPath = "${legacyPath}";\n`],
  [`${fixtureDirectory}/external.ts`, `export const external = "${externalIdentifier}";\n`],
  [`${fixtureDirectory}/excessive-weight.css`, `.title { font-weight: 700; }\n`],
  [`${fixtureDirectory}/arbitrary-weight.tsx`, `export const title = "font-[800]";\n`],
  [
    `${fixtureDirectory}/embedded-external.ts`,
    `export const embeddedExternal = "prefix${externalIdentifier}Suffix";\n`,
  ],
  [`${fixtureDirectory}/meta/note.md`, `ordinary metadata ${externalIdentifier}\n`],
  [`${fixtureDirectory}/style.md`, "문장 \u2014 설명\n"],
  [`${fixtureDirectory}/contracts/schema.graphql`, `type ${externalIdentifier}Query { id: ID! }\n`],
]);
const researchFixture = `research/${externalIdentifier}-reference.md`;

before(() => {
  mkdirSync(fixtureDirectory, { recursive: true });
  for (const [file, source] of fixtures) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, source);
  }
  mkdirSync(path.dirname(researchFixture), { recursive: true });
  writeFileSync(researchFixture, `Primary source: https://example.com/${externalIdentifier}\n`);
});

after(() => {
  rmSync(fixtureDirectory, { recursive: true, force: true });
  rmSync(researchFixture, { force: true });
});

test("reports every prohibited identifier with its exact relative path", () => {
  const result = spawnSync(process.execPath, ["scripts/check-no-excuse.mjs"], { encoding: "utf8" });

  assert.equal(result.status, 1);

  for (const file of fixtures.keys()) {
    assert.match(result.stderr, new RegExp(`^${file.replaceAll("/", "\\/")}:`, "m"));
  }

  assert.doesNotMatch(
    result.stderr,
    new RegExp(`^${researchFixture.replaceAll("/", "\\/")}:`, "m"),
  );
});

test("excludes only active generated repository paths", () => {
  assert.equal(isIgnored("packages/design-system/src/__generated__/query.ts"), true);
  assert.equal(isIgnored("apps/web/src/routeTree.gen.ts"), true);
  assert.equal(isIgnored("apps/web/project.inlang/README.md"), true);
  assert.equal(isIgnored("apps/web/src/paraglide/README.md"), true);
  assert.equal(isIgnored("apps/server/schema.graphql"), true);
  assert.equal(isIgnored("apps/server/drizzle/meta/0001_snapshot.json"), true);
  assert.equal(isIgnored(".yarn/releases/yarn-4.17.1.cjs"), true);
  assert.equal(isIgnored("apps/web/.next/cache/types.ts"), false);
  assert.equal(isIgnored("docs/meta/note.md"), false);
  assert.equal(isIgnored("docs/contracts/schema.graphql"), false);
});

test("reports forbidden framework artifact directories even when Git ignores them", () => {
  const root = mkdtempSync(path.join(tmpdir(), "working-cv-no-excuse-"));

  try {
    const init = spawnSync("git", ["init", "--quiet", root], { encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);

    writeFileSync(path.join(root, ".gitignore"), ".next/\n.open-next/\n");
    for (const directory of ["apps/web/.next", "apps/web/.open-next"]) {
      mkdirSync(path.join(root, directory), { recursive: true });
      writeFileSync(path.join(root, directory, "artifact.txt"), "generated\n");
    }

    const result = spawnSync(process.execPath, [path.resolve("scripts/check-no-excuse.mjs")], {
      cwd: root,
      encoding: "utf8",
    });

    assert.equal(result.status, 1);
    assert.match(result.stderr, /^apps\/web\/\.next:1:1: \[no-inactive-framework-artifact\]/m);
    assert.match(result.stderr, /^apps\/web\/\.open-next:1:1: \[no-inactive-framework-artifact\]/m);
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
});
