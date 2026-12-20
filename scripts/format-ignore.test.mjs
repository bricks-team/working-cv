import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cacheFile = resolve(
  root,
  "apps/web/project.inlang/cache/paraglide-js/format-ignore-probe.json",
);

await test("oxfmt --check passes after the web build leaves the inlang compiler cache", () => {
  const previous = existsSync(cacheFile) ? readFileSync(cacheFile) : null;
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, '{"version":1,"compilerVersion":"probe"}');
  try {
    const ignored = spawnSync("git", ["check-ignore", "-q", cacheFile], { cwd: root });
    assert.equal(ignored.status, 0, "the inlang compiler cache must stay untracked");

    const format = spawnSync(resolve(root, "node_modules/.bin/oxfmt"), ["--check", "."], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(format.status, 0, format.stdout + format.stderr);
  } finally {
    if (previous) writeFileSync(cacheFile, previous);
    else rmSync(cacheFile, { force: true });
  }
});
