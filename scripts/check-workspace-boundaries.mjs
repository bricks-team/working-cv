import { parse } from "@babel/parser";
import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { repositoryFiles } from "./check-writing.mjs";

const forbiddenWebImports = [
  "@working-cv/server",
  "@pothos/core",
  "@pothos/plugin-relay",
  "better-auth/adapters",
  "drizzle-orm",
  "graphql-yoga",
  "~/lib/auth",
  "~/lib/db",
  "~/lib/graphql",
];

export function findForbiddenWebImports(source, file) {
  const plugins = [];
  if (/\.[cm]?tsx?$/.test(file)) plugins.push("typescript");
  if (/\.[jt]sx$/.test(file)) plugins.push("jsx");
  const tree = parse(source, { sourceType: "unambiguous", plugins });
  const server = resolve("apps/server");
  const violations = [];
  const visit = (node) => {
    if (!node || typeof node.type !== "string") return;
    if (
      [
        "ImportDeclaration",
        "ExportNamedDeclaration",
        "ExportAllDeclaration",
        "ImportExpression",
        "TSImportType",
      ].includes(node.type)
    ) {
      const target = node.source ?? node.argument;
      const specifier =
        target?.type === "StringLiteral"
          ? target.value
          : target?.type === "TemplateLiteral" && target.expressions.length === 0
            ? target.quasis[0].value.cooked
            : null;
      if (specifier) {
        const targetPath = specifier.startsWith(".") ? resolve(dirname(file), specifier) : null;
        if (
          forbiddenWebImports.some(
            (name) => specifier === name || specifier.startsWith(name + "/"),
          ) ||
          targetPath === server ||
          targetPath?.startsWith(server + sep)
        ) {
          violations.push(
            `${file}:${target.loc.start.line}:${target.loc.start.column + 1}: forbidden server import ${specifier}`,
          );
        }
      }
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(visit);
      else visit(child);
    }
  };
  visit(tree.program);
  return violations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = repositoryFiles().filter((file) => /^apps\/web\/src\/.*\.[cm]?[jt]sx?$/.test(file));
  const violations = files.flatMap((file) =>
    findForbiddenWebImports(readFileSync(file, "utf8"), file),
  );
  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else console.log("Web workspace boundary is clean.");
}
