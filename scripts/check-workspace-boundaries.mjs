import { readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { parseWebEnv } from "../apps/web/src/constants/env-schema.ts";
import { isValidUsername, USERNAME_PATTERN } from "../packages/username/src/index.ts";
import { parseSourceFile, repositoryFiles } from "./check-writing.mjs";

const appImports = ["@working-cv/server", "@working-cv/web", "~/", "react-relay", "relay-runtime"];
const boundaries = [
  {
    source: "packages/cv-document/src",
    directories: ["apps"],
    imports: [
      ...appImports,
      ...builtinModules,
      ...builtinModules.map((name) => "node:" + name),
      "bun",
      "bun:sqlite",
    ],
  },
  {
    source: "apps/web/src",
    directories: ["apps/server"],
    imports: [
      "@working-cv/server",
      "@pothos/core",
      "@pothos/plugin-relay",
      "better-auth/adapters",
      "drizzle-orm",
      "graphql-yoga",
      "~/lib/auth",
      "~/lib/db",
      "~/lib/graphql",
    ],
  },
  {
    source: "packages/design-system/src",
    directories: ["apps"],
    imports: appImports,
  },
  {
    source: "docs/storybook",
    directories: ["apps", "packages/design-system/src"],
    imports: [...appImports, "@working-cv/design-system/src"],
  },
];

function findForbiddenImports(source, file, { directories, imports }) {
  const tree = parseSourceFile(source, file);
  const forbiddenDirectories = directories.map((directory) => resolve(directory));
  const violations = [];
  const visit = (node) => {
    if (!node || typeof node.type !== "string") return;
    if (
      node.type === "ImportDeclaration" &&
      node.source.value === "react-relay" &&
      !file.endsWith(".graphql.ts") &&
      node.specifiers.some((item) => item.imported?.name === "graphql")
    ) {
      violations.push(`${file}: define Relay documents in adjacent .graphql.ts files`);
    }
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
      let specifier = null;
      if (target?.type === "StringLiteral") specifier = target.value;
      else if (target?.type === "TemplateLiteral" && target.expressions.length === 0)
        specifier = target.quasis[0].value.cooked;
      if (specifier) {
        const targetPath = specifier.startsWith(".") ? resolve(dirname(file), specifier) : null;
        if (
          imports.some(
            (name) =>
              specifier === name || specifier.startsWith(name.endsWith("/") ? name : name + "/"),
          ) ||
          forbiddenDirectories.some(
            (directory) => targetPath === directory || targetPath?.startsWith(directory + sep),
          )
        ) {
          violations.push(
            `${file}:${target.loc.start.line}:${target.loc.start.column + 1}: workspace boundary forbids ${specifier}; use a public shared package entry point`,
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
  const files = repositoryFiles().filter((file) => /\.[cm]?[jt]sx?$/.test(file));
  const violations = files.flatMap((file) => {
    const boundary = boundaries.find(({ source }) => file.startsWith(source + "/"));
    return boundary ? findForbiddenImports(readFileSync(file, "utf8"), file, boundary) : [];
  });

  for (const file of repositoryFiles(process.cwd(), ["apps/web"]).filter((path) =>
    /\/\.env(?:\..+)?$/.test(path),
  )) {
    try {
      parseWebEnv(parseEnv(readFileSync(file, "utf8")));
    } catch (error) {
      violations.push(file + ": " + error.message);
    }
  }

  const designRoot = "packages/design-system/src";
  const exports = new Set(
    parseSourceFile(readFileSync(designRoot + "/index.ts", "utf8"), designRoot + "/index.ts")
      .program.body.filter(
        (node) => node.type === "ExportAllDeclaration" || node.type === "ExportNamedDeclaration",
      )
      .map((node) => node.source?.value),
  );
  const components = new Set();
  for (const file of files) {
    if (/\.stories\.[jt]sx?$/.test(file) && !file.startsWith("docs/storybook/stories/"))
      violations.push(`${file}: place stories in docs/storybook/stories`);
    if (file.startsWith(designRoot + "/components/")) components.add(file.split("/")[4]);
  }
  for (const name of components) {
    if (
      !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) ||
      !files.includes(`${designRoot}/components/${name}/index.ts`) ||
      !exports.has("./components/" + name)
    )
      violations.push(
        `${designRoot}/components/${name}: use a kebab-case folder with a public index.ts export`,
      );
  }

  const routeTree = "apps/web/src/routeTree.gen.ts";
  const routes = parseSourceFile(readFileSync(routeTree, "utf8"), routeTree)
    .program.body.map((node) => node.declaration)
    .find(
      (node) => node?.type === "TSInterfaceDeclaration" && node.id.name === "FileRoutesByFullPath",
    );
  if (!routes) {
    violations.push(
      `${routeTree}: regenerate the TanStack Router tree to verify username reservations`,
    );
  }
  const routeSegments = new Set();
  for (const route of routes?.body.body ?? []) {
    if (route.type !== "TSPropertySignature" || route.key.type !== "StringLiteral") continue;
    const segment = route.key.value.split("/")[1]?.toLowerCase();
    if (segment && USERNAME_PATTERN.test(segment)) routeSegments.add(segment);
  }
  for (const segment of routeSegments) {
    if (isValidUsername(segment)) {
      violations.push(`/${segment}: reserve this route segment in packages/username/src/index.ts`);
    }
  }

  const usernameManifest = "packages/username/package.json";
  const usernamePackage = JSON.parse(readFileSync(usernameManifest, "utf8"));
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"]) {
    if (Object.keys(usernamePackage[field] ?? {}).length) {
      violations.push(
        `${usernameManifest}: keep runtime dependencies out of the shared username package`,
      );
    }
  }

  const configDirectory = "packages/typescript-config";
  const baseConfig = `${configDirectory}/base.json`;
  const reactConfig = `${configDirectory}/react-library.json`;
  const basePreset = JSON.parse(readFileSync(baseConfig, "utf8"));
  const reactPreset = JSON.parse(readFileSync(reactConfig, "utf8"));
  if (reactPreset.extends !== "./base.json") {
    violations.push(`${reactConfig}: inherit the shared compiler contract through ./base.json`);
  }
  for (const [file, preset] of [
    [baseConfig, basePreset],
    [reactConfig, reactPreset],
  ]) {
    const { compilerOptions = {} } = preset;
    for (const option of ["baseUrl", "paths", "rootDirs", "typeRoots", "types"]) {
      if (Object.hasOwn(compilerOptions, option)) {
        violations.push(`${file}: declare compilerOptions.${option} in the consuming workspace`);
      }
    }
    for (const [option, expected] of Object.entries({
      strict: true,
      isolatedModules: true,
      noEmit: true,
      moduleResolution: "bundler",
    })) {
      if ((compilerOptions[option] ?? basePreset.compilerOptions?.[option]) !== expected) {
        violations.push(`${file}: preserve compilerOptions.${option} = ${expected}`);
      }
    }
  }
  for (const option of [
    "jsx",
    "jsxImportSource",
    "jsxFactory",
    "jsxFragmentFactory",
    "reactNamespace",
  ]) {
    if (Object.hasOwn(basePreset.compilerOptions ?? {}, option)) {
      violations.push(`${baseConfig}: move compilerOptions.${option} to react-library.json`);
    }
  }

  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else
    console.log("Workspace boundaries, route reservations, and shared compiler presets are valid.");
}
