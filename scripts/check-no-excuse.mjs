#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";

const EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const IGNORED_DIRS = new Set(["node_modules", ".git", ".nx"]);
const FORBIDDEN_ARTIFACT_DIRECTORIES = ["apps/web/.next", "apps/web/.open-next"];
const TS_IGNORE_RE = /@ts-ignore/;
const TS_EXPECT_ERROR_RE = /@ts-expect-error/;
const LEGACY_PACKAGE = ["@working-cv", "ui"].join("/");
const LEGACY_PATH = ["packages", "ui"].join("/");
const EXTERNAL_IDENTIFIER = ["se", "ed"].join("");
const EXCESSIVE_FONT_WEIGHT_RE =
  /font-(?:extrabold|black)|font-\[(?:[7-9]00|[1-9]\d{3,})\]|font-weight\s*:\s*(?:[7-9]00|[1-9]\d{3,})|fontWeight\s*[:=]\s*(?:[7-9]00|[1-9]\d{3,})/gi;
const IDENTIFIER_RULES = [
  {
    id: "no-em-dash-in-docs",
    pattern: /\u2014/g,
    appliesTo: (file) => file.endsWith(".md"),
    message: "Repository Markdown must not use em dashes",
  },
  {
    id: "no-legacy-design-system-package",
    pattern: new RegExp(`${LEGACY_PACKAGE}|${LEGACY_PATH}`, "gi"),
    appliesTo: () => true,
    message: "Legacy design-system identifiers are not allowed in the new package",
  },
  {
    id: "no-prohibited-external-identifier",
    pattern: new RegExp(EXTERNAL_IDENTIFIER, "gi"),
    appliesTo: (file) => !file.startsWith("research/"),
    message: "Prohibited external identifiers are not allowed",
  },
  {
    id: "max-font-weight-600",
    pattern: EXCESSIVE_FONT_WEIGHT_RE,
    appliesTo: (file) => /\.(?:css|[cm]?tsx?)$/.test(file),
    message: "Font weights above 600 are not allowed",
  },
];

export function isIgnored(file) {
  const parts = file.split(path.sep);
  return (
    file.startsWith(".yarn/releases/") ||
    parts.some((part) => IGNORED_DIRS.has(part)) ||
    parts.includes("__generated__") ||
    file === "apps/web/src/routeTree.gen.ts" ||
    file === "apps/web/project.inlang/README.md" ||
    file === "apps/web/src/paraglide/README.md" ||
    file === "apps/server/schema.graphql" ||
    file.startsWith("apps/server/drizzle/meta/")
  );
}

function discoverRepositoryFiles() {
  return execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .filter((file) => existsSync(file))
    .filter((file) => !isIgnored(file));
}

function findForbiddenArtifactDirectories() {
  return FORBIDDEN_ARTIFACT_DIRECTORIES.filter((directory) => existsSync(directory));
}

function discoverTypeScriptFiles(files) {
  return files
    .filter((file) => EXTENSIONS.has(path.extname(file)))
    .filter((file) => !file.endsWith(".d.ts"))
    .filter((file) => !file.endsWith(".d.mts"))
    .filter((file) => !file.endsWith(".d.cts"));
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

function checkComment(comment, file, violations) {
  if (TS_IGNORE_RE.test(comment.value)) {
    report(violations, file, comment, "no-ts-ignore", "`@ts-ignore` is not allowed");
  }
  if (TS_EXPECT_ERROR_RE.test(comment.value)) {
    report(violations, file, comment, "no-ts-expect-error", "`@ts-expect-error` is not allowed");
  }
}

function typeAnnotationOf(node) {
  return node?.type === "TSTypeAnnotation" ? node.typeAnnotation : node;
}

function checkNode(node, file, violations) {
  if (
    (node.type === "TSAsExpression" || node.type === "TSTypeAssertion") &&
    node.typeAnnotation?.type === "TSAnyKeyword"
  ) {
    report(violations, file, node, "no-any-assertion", "`as any` is not allowed");
  }
  if (
    (node.type === "TSAsExpression" || node.type === "TSTypeAssertion") &&
    node.typeAnnotation?.type === "TSUnknownKeyword"
  ) {
    report(violations, file, node, "no-unknown-assertion", "`as unknown` is not allowed");
  }
  if (node.type === "TSNonNullExpression") {
    report(violations, file, node, "no-non-null-assertion", "Non-null assertions are not allowed");
  }
  if (node.type === "TSEnumDeclaration") {
    report(violations, file, node, "no-enum", "`enum` is not allowed");
  }
  if (node.type === "TSAnyKeyword") {
    report(violations, file, node, "no-any-annotation", "`any` annotations are not allowed");
  }
  if (
    (node.type === "FunctionDeclaration" ||
      node.type === "FunctionExpression" ||
      node.type === "ArrowFunctionExpression" ||
      node.type === "ObjectMethod" ||
      node.type === "ClassMethod") &&
    typeAnnotationOf(node.returnType)?.type === "TSAnyKeyword"
  ) {
    report(
      violations,
      file,
      node,
      "no-explicit-any-return",
      "Explicit `any` return types are not allowed",
    );
  }
  if (
    node.type === "ThrowStatement" &&
    (node.argument?.type === "StringLiteral" || node.argument?.type === "NumericLiteral")
  ) {
    report(violations, file, node, "no-throw-literal", "Throw Error objects instead of literals");
  }
  if (
    node.type === "ExportNamedDeclaration" &&
    node.declaration?.type === "VariableDeclaration" &&
    node.declaration.kind !== "const"
  ) {
    report(violations, file, node, "no-mutable-export", "Mutable exports are not allowed");
  }
  if (node.type === "CatchClause" && node.body.body.length === 0) {
    report(violations, file, node, "empty-catch", "Empty catch blocks are not allowed");
  }
}

function checkFile(file) {
  const source = readFileSync(file, "utf8");
  const ast = parse(source, {
    sourceType: "module",
    errorRecovery: false,
    plugins: ["typescript", ...(file.endsWith("x") ? ["jsx"] : [])],
  });
  const violations = [];
  for (const comment of ast.comments ?? []) {
    checkComment(comment, file, violations);
  }
  visitEvery(ast.program, (node) => checkNode(node, file, violations));
  return violations;
}

function checkIdentifiers(file) {
  const source = readFileSync(file, "utf8");
  const violations = [];

  for (const rule of IDENTIFIER_RULES) {
    if (!rule.appliesTo(file)) {
      continue;
    }

    for (const match of source.matchAll(rule.pattern)) {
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

  return violations;
}

function main() {
  const forbiddenArtifactDirectories = findForbiddenArtifactDirectories();
  if (forbiddenArtifactDirectories.length > 0) {
    for (const directory of forbiddenArtifactDirectories) {
      console.error(
        `${directory}:1:1: [no-inactive-framework-artifact] ` +
          "Inactive framework artifact directories are not allowed",
      );
    }
    console.error(`${forbiddenArtifactDirectories.length} forbidden artifact directories.`);
    process.exit(1);
  }

  const repositoryFiles = discoverRepositoryFiles();
  const typeScriptFiles = discoverTypeScriptFiles(repositoryFiles);
  const violations = [
    ...repositoryFiles.flatMap(checkIdentifiers),
    ...typeScriptFiles.flatMap(checkFile),
  ];

  for (const violation of violations) {
    console.error(
      `${violation.filePath}:${violation.line}:${violation.column}: ` +
        `[${violation.ruleId}] ${violation.message}`,
    );
  }

  if (violations.length > 0) {
    console.error(`${violations.length} violation(s) in ${repositoryFiles.length} file(s).`);
    process.exit(1);
  }

  console.log(`No violations in ${repositoryFiles.length} file(s).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
