#!/usr/bin/env node

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  documentOwner,
  parseSourceFile,
  repositoryFiles,
  stylesheetComments,
} from "./check-writing.mjs";

const EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const IGNORED_DIRS = new Set(["node_modules", ".git", ".nx"]);
const documentation = JSON.parse(
  readFileSync(new URL("../config/documentation.json", import.meta.url), "utf8"),
);
const EXCESSIVE_FONT_WEIGHT_RE =
  /(?<![\w-])font-(?:extrabold|black)(?![\w-])|font-\[(?:[7-9]00|[1-9]\d{3,})\]|font-weight\s*:\s*(?:[7-9]00|[1-9]\d{3,})|fontWeight\s*[:=]\s*(?:[7-9]00|[1-9]\d{3,})/gi;
const IDENTIFIER_RULES = [
  {
    id: "no-em-dash-in-docs",
    pattern: /\u2014/g,
    appliesTo: (file) => file.endsWith(".md"),
    message: "Repository Markdown must not use em dashes",
  },
  {
    id: "max-font-weight-600",
    pattern: EXCESSIVE_FONT_WEIGHT_RE,
    appliesTo: (file) => /\.(?:css|[cm]?tsx?)$/.test(file),
    message: "Font weights above 600 are not allowed",
  },
];

export function isIgnored(file) {
  return (
    file.split(path.sep).some((part) => IGNORED_DIRS.has(part)) ||
    file === "apps/server/schema.graphql" ||
    Boolean(documentOwner(file, documentation)?.excluded)
  );
}

function report(violations, file, node, ruleId, message) {
  violations.push({
    filePath: file,
    line: node.loc?.start.line ?? 1,
    column: (node.loc?.start.column ?? 0) + 1,
    ruleId,
    message,
  });
}

function visitEvery(value, callback) {
  if (!value || typeof value !== "object") {
    return;
  }
  if (typeof value.type === "string") {
    callback(value);
  }
  for (const [key, child] of Object.entries(value)) {
    if (key !== "loc" && key !== "start" && key !== "end" && key !== "extra") {
      if (Array.isArray(child)) {
        for (const item of child) {
          visitEvery(item, callback);
        }
      } else {
        visitEvery(child, callback);
      }
    }
  }
}

function checkNode(node, file, violations) {
  if (
    /^apps\/server\/src\/graphql\/(?:types|mutations|career-workflows)\.ts$/.test(file) &&
    (node.type === "MemberExpression" || node.type === "OptionalMemberExpression") &&
    (node.computed ? node.property.value : node.property.name) === "db"
  ) {
    report(
      violations,
      file,
      node,
      "resolver-db",
      "Use ownerData or a scoped data loader in GraphQL resolvers",
    );
  }
  if (
    file === "apps/server/src/db/owner-data.ts" &&
    (node.type === "ArrowFunctionExpression" ||
      node.type === "ObjectMethod" ||
      node.type === "FunctionDeclaration") &&
    node.params.some(
      (parameter) =>
        ["userId", "ownerId"].includes(parameter.name) ||
        parameter.typeAnnotation?.typeAnnotation?.typeName?.name === "SQL",
    )
  ) {
    report(
      violations,
      file,
      node,
      "owner-input",
      "Derive the owner from context and build SQL inside the data layer",
    );
  }
  if (
    file.startsWith("apps/server/src/") &&
    file !== "apps/server/src/platform/operation-logging.ts" &&
    (node.type === "CallExpression" || node.type === "OptionalCallExpression") &&
    node.callee.object?.name === "console" &&
    node.arguments.some((argument) => argument.type !== "StringLiteral")
  ) {
    report(
      violations,
      file,
      node,
      "server-log-data",
      "Use static messages or observeOperation, not runtime data",
    );
  }
  if (
    (node.type === "TSAsExpression" || node.type === "TSTypeAssertion") &&
    node.typeAnnotation?.type === "TSUnknownKeyword"
  ) {
    report(violations, file, node, "no-unknown-assertion", "`as unknown` is not allowed");
  }
  if (node.type === "TSEnumDeclaration") {
    report(violations, file, node, "no-enum", "`enum` is not allowed");
  }
}

function checkFile(file) {
  const source = readFileSync(file, "utf8");
  const violations = [];
  const ast = EXTENSIONS.has(path.extname(file)) ? parseSourceFile(source, file) : null;

  const comments = file.endsWith(".css") ? stylesheetComments(source, file) : (ast?.comments ?? []);

  for (const rule of IDENTIFIER_RULES) {
    if (!rule.appliesTo(file)) {
      continue;
    }

    for (const match of source.matchAll(rule.pattern)) {
      if (comments.some(({ start, end }) => start <= match.index && match.index < end)) continue;
      const prefix = source.slice(0, match.index);
      const line = prefix.split("\n").length;
      const lastNewline = prefix.lastIndexOf("\n");
      violations.push({
        filePath: file,
        line,
        column: match.index - lastNewline,
        ruleId: rule.id,
        message: rule.message,
      });
    }
  }

  if (ast && !/\.d\.[cm]?ts$/.test(file)) {
    visitEvery(ast.program, (node) => checkNode(node, file, violations));
  }
  return violations;
}

function main() {
  const files = repositoryFiles().filter(
    (file) => IDENTIFIER_RULES.some((rule) => rule.appliesTo(file)) && !isIgnored(file),
  );
  const violations = files.flatMap(checkFile);

  for (const violation of violations) {
    console.error(
      `${violation.filePath}:${violation.line}:${violation.column}: ` +
        `[${violation.ruleId}] ${violation.message}`,
    );
  }

  if (violations.length > 0) {
    console.error(`${violations.length} violation(s) in ${files.length} file(s).`);
    process.exit(1);
  }

  console.log(`No violations in ${files.length} file(s).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
