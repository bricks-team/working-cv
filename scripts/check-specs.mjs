import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSourceFile, repositoryFiles } from "./check-writing.mjs";

export function checkSpecs(registry, root = process.cwd()) {
  const violations = [];
  const ids = new Set();
  const suites = new Set();
  if (!Array.isArray(registry) || registry.length === 0)
    return ["Spec registry must be a nonempty array"];
  for (const entry of registry) {
    if (!/^[A-Z]+-\d{3}$/.test(entry.id) || ids.has(entry.id))
      violations.push(`Invalid or duplicate spec ID: ${entry.id}`);
    ids.add(entry.id);
    if (typeof entry.suite !== "string" || !existsSync(resolve(root, entry.suite))) {
      violations.push(`Missing spec suite: ${entry.suite}`);
      continue;
    }
    if (suites.has(entry.suite)) violations.push(`Duplicate spec suite: ${entry.suite}`);
    suites.add(entry.suite);
    if (!Array.isArray(entry.clauses) || !entry.clauses.length) {
      violations.push(`${entry.id}: Bind at least one clause`);
      continue;
    }
    const names = new Set();
    const tests = parseSourceFile(readFileSync(resolve(root, entry.suite), "utf8"), entry.suite)
      .program.body.map(({ expression }) =>
        expression?.type === "AwaitExpression" ? expression.argument : expression,
      )
      .filter((call) => call?.type === "CallExpression" && call.callee.name === "test")
      .map((call) => call.arguments[0]?.value);
    for (const name of tests) {
      if (!name || !entry.clauses.some((clause) => clause.test === name))
        violations.push(entry.suite + ": register test " + name);
    }
    for (const clause of entry.clauses) {
      if (!clause.test || names.has(clause.test))
        violations.push(`${entry.id}: Invalid or duplicate test`);
      else if (tests.filter((name) => name === clause.test).length !== 1)
        violations.push(`${entry.id}: Expected one test: ${entry.suite}#${clause.test}`);
      names.add(clause.test);
      if (!Array.isArray(clause.source) || !clause.source.length) {
        violations.push(`${entry.id}/${clause.test}: Missing source bindings`);
        continue;
      }
      for (const file of clause.source) {
        if (typeof file !== "string" || !existsSync(resolve(root, file)))
          violations.push(`${entry.id}: Missing source path: ${file}`);
      }
    }
  }
  for (const file of repositoryFiles(root, ["specs"])) {
    if (/\.test\.[cm]?[jt]sx?$/.test(file) && !suites.has(file)) {
      violations.push("Unregistered suite: " + file);
    }
  }
  return violations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const registry = JSON.parse(readFileSync("specs/registry.json", "utf8"));
  const violations = checkSpecs(registry);
  violations.forEach((item) => console.error(item));
  if (violations.length) process.exitCode = 1;
  else console.log("Spec IDs, clauses, and source paths are valid.");
}
