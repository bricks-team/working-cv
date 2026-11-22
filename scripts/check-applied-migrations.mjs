import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const migrations = "apps/server/drizzle";
const journal = `${migrations}/meta/_journal.json`;

export function checkAppliedMigrations(base, cwd = process.cwd()) {
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" });
  const commit = git("rev-parse", "--verify", "--end-of-options", `${base}^{commit}`).trim();
  const changed = git(
    "diff",
    "--name-only",
    "--no-renames",
    "--diff-filter=DMT",
    "-z",
    commit,
    "--",
    migrations,
  );
  const violations = changed
    .split("\0")
    .filter((file) => file && file !== journal)
    .map((file) => `Applied migration file changed: ${file}`);
  const before = JSON.parse(git("show", `${commit}:${journal}`));
  const after = JSON.parse(readFileSync(`${cwd}/${journal}`, "utf8"));
  const { entries: applied, ...originalMetadata } = before;
  const { entries: current, ...metadata } = after;
  if (!isDeepStrictEqual(originalMetadata, metadata))
    violations.push(`Applied migration journal metadata changed: ${journal}`);
  for (const [index, original] of applied.entries()) {
    if (!isDeepStrictEqual(current[index], original))
      violations.push(`Applied migration journal entry changed or moved: ${original.tag}`);
  }
  return violations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv.slice(2).find((argument) => argument !== "--");
  if (!base) throw new Error("Pass the protected base commit or ref.");
  const violations = checkAppliedMigrations(base);
  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else console.log("Applied migrations match the base.");
}
