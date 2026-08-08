#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FORBIDDEN_WEB_IMPORTS = [
  "@pothos/core",
  "@pothos/plugin-relay",
  "better-auth/adapters",
  "drizzle-orm",
  "graphql-yoga",
  "~/lib/auth",
  "~/lib/db",
  "~/lib/graphql",
];

const IMPORT_RE = /(?:from\s+|import\s*)["']([^"']+)["']/g;

export function findForbiddenWebImports(source, file) {
  const violations = [];
  for (const match of source.matchAll(IMPORT_RE)) {
    const specifier = match[1];
    if (
      FORBIDDEN_WEB_IMPORTS.some(
        (forbidden) => specifier === forbidden || specifier.startsWith(`${forbidden}/`),
      )
    ) {
      violations.push(`${file}: forbidden server import ${specifier}`);
    }
  }
  return violations;
}

export function checkWorkspaceBoundaries(files) {
  return files.flatMap((file) =>
    existsSync(file) ? findForbiddenWebImports(readFileSync(file, "utf8"), file) : [],
  );
}

function trackedWebFiles() {
  return execFileSync("git", ["ls-files", "apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const violations = checkWorkspaceBoundaries(trackedWebFiles());
  for (const violation of violations) {
    console.error(violation);
  }
  if (violations.length > 0) {
    process.exit(1);
  }
  console.log("Web workspace boundary is clean.");
}
