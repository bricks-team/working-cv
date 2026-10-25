import { parse } from "@babel/parser";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { repositoryFiles } from "./check-writing.mjs";

const runnerNames = new Set(["describe", "it", "test", "suite", "isolatedTest"]);

function bindingNames(node) {
  if (!node) return [];
  if (node.type === "Identifier") return [node.name];
  if (node.type === "RestElement") return bindingNames(node.argument);
  if (node.type === "AssignmentPattern") return bindingNames(node.left);
  if (node.type === "ObjectPattern")
    return node.properties.flatMap((property) => bindingNames(property.value ?? property.argument));
  if (node.type === "ArrayPattern") return node.elements.flatMap(bindingNames);
  return [];
}

const propertyName = (node) => (node.computed ? node.property.value : node.property.name);

export function checkTestSource(source, file) {
  const plugins = file.endsWith(".mjs")
    ? []
    : ["typescript", ...(file.endsWith(".tsx") ? ["jsx"] : [])];
  const tree = parse(source, { sourceType: "module", plugins });
  const runners = new Map();
  for (const node of tree.program.body) {
    if (node.type !== "ImportDeclaration") continue;
    const module = node.source.value;
    const namespace = ["vitest", "node:test", "@playwright/test"].includes(module);
    if (!namespace && !/(?:^|\/)fixtures$/.test(module)) continue;
    for (const specifier of node.specifiers) {
      if (specifier.type === "ImportNamespaceSpecifier")
        runners.set(specifier.local.name, "namespace");
      else if (specifier.type === "ImportDefaultSpecifier" && module === "node:test")
        runners.set(specifier.local.name, "runner");
      else if (specifier.type === "ImportSpecifier" && runnerNames.has(specifier.imported.name))
        runners.set(specifier.local.name, "runner");
      else if (
        specifier.type === "ImportSpecifier" &&
        ["fit", "fdescribe"].includes(specifier.imported.name)
      )
        runners.set(specifier.local.name, "focused");
    }
  }
  const errors = [];
  const isRunner = (node, shadowed) => {
    if (!node) return false;
    if (node.type === "Identifier")
      return !shadowed.has(node.name) && runners.get(node.name) === "runner";
    if (["CallExpression", "OptionalCallExpression"].includes(node.type))
      return isRunner(node.callee, shadowed);
    if (["MemberExpression", "OptionalMemberExpression"].includes(node.type)) {
      if (
        node.object.type === "Identifier" &&
        !shadowed.has(node.object.name) &&
        runners.get(node.object.name) === "namespace"
      )
        return runnerNames.has(propertyName(node));
      return isRunner(node.object, shadowed);
    }
    return false;
  };
  for (const statement of tree.program.body) {
    const declaration =
      statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    if (declaration?.type !== "VariableDeclaration") continue;
    for (const entry of declaration.declarations) {
      if (entry.id.type !== "Identifier") continue;
      if (entry.init?.type === "Identifier" && runners.has(entry.init.name))
        runners.set(entry.id.name, runners.get(entry.init.name));
      if (
        entry.init?.type === "CallExpression" &&
        entry.init.callee.type === "MemberExpression" &&
        propertyName(entry.init.callee) === "extend" &&
        isRunner(entry.init.callee.object, new Set())
      )
        runners.set(entry.id.name, "runner");
    }
  }
  const visit = (node, inherited = new Set()) => {
    if (!node || typeof node !== "object" || typeof node.type !== "string") return;
    const shadowed = new Set(inherited);
    if (
      ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(node.type)
    ) {
      node.params.flatMap(bindingNames).forEach((name) => shadowed.add(name));
      if (node.id) shadowed.add(node.id.name);
    }
    if (node.type === "BlockStatement") {
      for (const statement of node.body) {
        if (statement.type === "VariableDeclaration")
          statement.declarations
            .flatMap((entry) => bindingNames(entry.id))
            .forEach((name) => shadowed.add(name));
        if (["FunctionDeclaration", "ClassDeclaration"].includes(statement.type) && statement.id)
          shadowed.add(statement.id.name);
      }
    }
    if (
      ["MemberExpression", "OptionalMemberExpression"].includes(node.type) &&
      propertyName(node) === "only" &&
      isRunner(node.object, shadowed)
    ) {
      errors.push(`${file}:${node.loc.start.line}: Remove focused runner selection`);
    }
    if (
      node.type === "CallExpression" &&
      node.callee.type === "Identifier" &&
      runners.get(node.callee.name) === "focused" &&
      !shadowed.has(node.callee.name)
    )
      errors.push(`${file}:${node.loc.start.line}: Remove focused runner alias`);
    if (
      node.type === "CallExpression" &&
      isRunner(node.callee, shadowed) &&
      node.arguments[0]?.type === "StringLiteral"
    ) {
      for (const argument of node.arguments.slice(1)) {
        if (
          argument.type === "ObjectExpression" &&
          argument.properties.some(
            (property) =>
              property.type === "ObjectProperty" &&
              (property.key.name ?? property.key.value) === "only" &&
              property.value.value === true,
          )
        ) {
          errors.push(`${file}:${argument.loc.start.line}: Remove focused test option`);
        }
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach((child) => visit(child, shadowed));
      else if (value?.type) visit(value, shadowed);
    }
  };
  visit(tree.program);
  return errors;
}

export function checkTestPath(file) {
  const entries = [
    /^apps\/web\/e2e\/.+\.spec\.ts$/,
    /^apps\/(?:web|server)\/src\/.+\.test\.tsx?$/,
    /^packages\/[^/]+\/src\/.+\.test\.tsx?$/,
    /^packages\/design-system\/tokens\/[^/]+\.test\.ts$/,
    /^scripts\/[^/]+\.test\.mjs$/,
    /^apps\/server\/scripts\/lib\/[^/]+\.test\.(?:ts|mjs)$/,
  ];
  if (entries.some((pattern) => pattern.test(file))) return [];
  return [
    `${file}: Place this test in a configured unit, repository, operations, or browser test root`,
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = [];
  const files = repositoryFiles().filter((file) => /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file));
  for (const file of files) {
    errors.push(...checkTestPath(file));
    try {
      errors.push(...checkTestSource(readFileSync(file, "utf8"), file));
    } catch (error) {
      errors.push(`${file}: ${error.message}`);
    }
  }
  errors.forEach((error) => console.error(error));
  if (errors.length) process.exitCode = 1;
  else
    console.log(
      `Test entry and focus checks passed for ${files.length} suites. Review behavior and coverage manually.`,
    );
}
