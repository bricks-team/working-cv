import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { checkAppliedMigrations } from "./check-applied-migrations.mjs";

test("compares applied files and journal order against a Git base", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "working-cv-migrations-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "ignore" });
  git("init", "--quiet");
  const directory = join(cwd, "apps/server/drizzle");
  mkdirSync(join(directory, "meta"), { recursive: true });
  const first = { idx: 0, tag: "0000_first" };
  const second = { idx: 1, tag: "0001_second" };
  const journal = join(directory, "meta/_journal.json");
  writeFileSync(journal, JSON.stringify({ version: "7", entries: [first, second] }));
  writeFileSync(join(directory, "0000_first.sql"), "SELECT 1;");
  writeFileSync(join(directory, "0001_second.sql"), "SELECT 2;");
  writeFileSync(join(directory, "meta/0001_snapshot.json"), "{}");
  git("add", ".");
  git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "commit", "-m", "fixture");

  writeFileSync(join(directory, "0002_next.sql"), "SELECT 3;");
  writeFileSync(join(directory, "meta/0002_snapshot.json"), "{}");
  writeFileSync(
    journal,
    JSON.stringify({ version: "7", entries: [first, second, { idx: 2, tag: "0002_next" }] }),
  );
  git("add", ".");
  assert.deepEqual(checkAppliedMigrations("HEAD", cwd), []);

  writeFileSync(join(directory, "0000_first.sql"), "SELECT 4;");
  renameSync(join(directory, "0001_second.sql"), join(directory, "0010_moved.sql"));
  rmSync(join(directory, "meta/0001_snapshot.json"));
  writeFileSync(journal, JSON.stringify({ version: "7", entries: [second, first] }));
  assert.deepEqual(checkAppliedMigrations("HEAD", cwd), [
    "Applied migration file changed: apps/server/drizzle/0000_first.sql",
    "Applied migration file changed: apps/server/drizzle/0001_second.sql",
    "Applied migration file changed: apps/server/drizzle/meta/0001_snapshot.json",
    "Applied migration journal entry changed or moved: 0000_first",
    "Applied migration journal entry changed or moved: 0001_second",
  ]);
});
