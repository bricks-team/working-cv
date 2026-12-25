#!/usr/bin/env node

import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const git = (args, env = {}) =>
  execFileSync("git", args, { encoding: "utf8", env: { ...process.env, ...env } }).trim();

function run(script) {
  const { status } = spawnSync("bun", ["run", script], { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}

function workingTree() {
  const directory = mkdtempSync(join(tmpdir(), "working-cv-index-"));
  const index = join(directory, "index");
  try {
    copyFileSync(git(["rev-parse", "--git-path", "index"]), index);
    git(["add", "--all"], { GIT_INDEX_FILE: index });
    return git(["write-tree"], { GIT_INDEX_FILE: index });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const receiptFile = git(["rev-parse", "--git-path", "verified-tree"]);
const receipt = (tree) =>
  [tree, execFileSync("node", ["--version"], { encoding: "utf8" }).trim(), Bun.version].join(" ");

const [mode, ...pushedTrees] = process.argv.slice(2);
if (mode === "--pushed" && pushedTrees.length === 0) {
  console.log("Nothing to verify: this push adds no commits.");
  process.exit(0);
}

run("security:audit");
const verified = existsSync(receiptFile) ? readFileSync(receiptFile, "utf8") : null;
if (mode === "--pushed" && pushedTrees.every((tree) => receipt(tree) === verified)) {
  console.log("Reusing the verification that already passed for this exact tree.");
  process.exit(0);
}

const tree = workingTree();
run("verify:local:full");
if (workingTree() === tree) writeFileSync(receiptFile, receipt(tree));
