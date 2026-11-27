import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { documentHeadingAnchors } from "./check-writing.mjs";

export function checkSpecs(registry, root = process.cwd()) {
  const violations = [];
  const ids = new Set();
  const documents = new Set();
  if (!Array.isArray(registry) || registry.length === 0)
    return ["Spec registry must be a nonempty array"];
  for (const entry of registry) {
    if (!/^[A-Z]+-\d{3}$/.test(entry.id) || ids.has(entry.id))
      violations.push(`Invalid or duplicate spec ID: ${entry.id}`);
    ids.add(entry.id);
    if (typeof entry.document !== "string" || !existsSync(resolve(root, entry.document))) {
      violations.push(`Missing spec document: ${entry.document}`);
      continue;
    }
    if (documents.has(entry.document))
      violations.push(`Duplicate spec document: ${entry.document}`);
    documents.add(entry.document);
    if (!Array.isArray(entry.clauses) || !entry.clauses.length) {
      violations.push(`${entry.id}: Bind at least one clause`);
      continue;
    }
    const anchors = new Set();
    const headings = documentHeadingAnchors(readFileSync(resolve(root, entry.document), "utf8"));
    for (const clause of entry.clauses) {
      let anchor;
      try {
        if (typeof clause.anchor === "string") anchor = decodeURIComponent(clause.anchor);
      } catch {
        anchor = undefined;
      }
      if (!anchor || anchors.has(anchor))
        violations.push(`${entry.id}: Invalid or duplicate clause anchor`);
      else if (!headings.has(anchor))
        violations.push(`${entry.id}: Missing heading: ${entry.document}#${clause.anchor}`);
      anchors.add(anchor);
      if (!Array.isArray(clause.source) || !clause.source.length) {
        violations.push(`${entry.id}/${clause.anchor}: Missing source bindings`);
        continue;
      }
      for (const file of clause.source) {
        if (typeof file !== "string" || !existsSync(resolve(root, file)))
          violations.push(`${entry.id}: Missing source path: ${file}`);
      }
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
