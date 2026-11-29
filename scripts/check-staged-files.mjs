#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const OXLINT_FILE_PATTERN = /\.(?:c|m)?(?:j|t)sx?$/;

export function parseNullSeparatedPaths(output) {
  return output.split("\0").filter(Boolean);
}

export function createCheckCommands(files) {
  const commands = [];
  const oxlintFiles = files.filter((file) => OXLINT_FILE_PATTERN.test(file));

  if (oxlintFiles.length > 0) {
    commands.push({
      args: [
        "run",
        "oxlint",
        "--report-unused-disable-directives",
        "--deny-warnings",
        "--",
        ...oxlintFiles,
      ],
      command: "bun",
    });
  }

  if (files.length > 0) {
    commands.push({
      args: ["run", "oxfmt", "--check", "--no-error-on-unmatched-pattern", "--", ...files],
      command: "bun",
    });
  }

  return commands;
}

function stagedFiles() {
  const output = execFileSync(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    { encoding: "utf8" },
  );
  return parseNullSeparatedPaths(output);
}

function checkStagedFiles(files) {
  for (const { command, args } of createCheckCommands(files)) {
    execFileSync(command, args, { stdio: "inherit" });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  checkStagedFiles(stagedFiles());
}
