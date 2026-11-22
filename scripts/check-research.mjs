#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const externalSections = [
  ["research-sources", "Sources"],
  ["research-adopt", "Adopt"],
  ["research-do-not-adopt", "Do Not Adopt"],
  ["research-provenance", "Provenance"],
  ["research-local-evidence", "Local Evidence"],
];

const internalSections = [
  ["research-decision", "Decision"],
  ["research-rationale", "Rationale"],
  ["research-local-evidence", "Local Evidence"],
];

function sectionContent(source, heading) {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return source
    .match(
      new RegExp(`(?:^|\\n)## ${escapedHeading}[ \\t]*\\n(?<content>[\\s\\S]*?)(?=\\n#{1,2} |$)`),
    )
    ?.groups.content.trim();
}

function violation(ruleId, message) {
  return { message, ruleId };
}

export function validateResearchNote(source, type, pathExists = existsSync) {
  const violations = [];

  if (type === "external" && !/(?:^|\n)- Reviewed: \d{4}-\d{2}-\d{2}\s*(?:\n|$)/.test(source)) {
    violations.push(violation("research-review-date", "Research note needs a reviewed date"));
  }

  const requiredSections = type === "external" ? externalSections : internalSections;
  for (const [ruleId, heading] of requiredSections) {
    if (!sectionContent(source, heading)) {
      violations.push(violation(ruleId, `Research note needs non-empty ${heading} content`));
    }
  }

  const sources = sectionContent(source, "Sources");
  if (type === "external" && sources && !/https:\/\//.test(sources)) {
    violations.push(
      violation("research-sources", "External research Sources need an HTTPS primary source"),
    );
  }

  if (type === "internal" && /https?:\/\//.test(source)) {
    violations.push(
      violation(
        "research-internal-external-url",
        "Internal research notes must rely on repository evidence, not external URLs",
      ),
    );
  }

  const evidence = sectionContent(source, "Local Evidence");
  const evidencePaths = [
    ...(evidence?.matchAll(
      /`(?<path>(?:apps|packages|docs|research)\/[^`]+|DESIGN\.md|AGENTS\.md)`/g,
    ) ?? []),
  ];
  if (evidence && evidencePaths.length === 0) {
    violations.push(
      violation("research-local-evidence-path", "Local Evidence needs a repository-relative path"),
    );
  }
  for (const match of evidencePaths) {
    const evidencePath = match.groups.path;
    if (!pathExists(evidencePath)) {
      violations.push(
        violation(
          "research-local-evidence-path",
          `Local evidence path does not exist: ${evidencePath}`,
        ),
      );
    }
  }

  return violations;
}

export function researchFiles(root = process.cwd()) {
  return execFileSync(
    "git",
    [
      "-C",
      root,
      "ls-files",
      "-co",
      "--exclude-standard",
      "--",
      "research/external",
      "research/internal",
    ],
    { encoding: "utf8" },
  )
    .split("\n")
    .filter((file) => file.endsWith(".md"))
    .filter((file) => existsSync(resolve(root, file)))
    .toSorted();
}

function researchType(file) {
  return file.startsWith("research/external/") ? "external" : "internal";
}

function main() {
  const violations = researchFiles().flatMap((file) =>
    validateResearchNote(readFileSync(file, "utf8"), researchType(file)).map((item) => ({
      ...item,
      file,
    })),
  );

  for (const item of violations) {
    console.error(`${item.file}: [${item.ruleId}] ${item.message}`);
  }

  if (violations.length > 0) {
    process.exit(1);
  }

  console.log("Research notes satisfy the provenance contract.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
