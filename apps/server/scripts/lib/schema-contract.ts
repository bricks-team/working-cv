import { CriticalityLevel, diff, type Change } from "@graphql-inspector/core";
import { execFileSync } from "node:child_process";
import { buildSchema } from "graphql";

type SchemaEnvironment = Readonly<Record<string, string | undefined>>;
type GitRunner = (command: string, args: string[]) => string;

const defaultGitRunner: GitRunner = (command, args) =>
  execFileSync(command, args, { encoding: "utf8" });

export function resolveSchemaBaseRef(args: readonly string[], environment: SchemaEnvironment) {
  return args[0] ?? environment.GRAPHQL_SCHEMA_BASE_REF ?? "origin/main";
}

export function readSchemaAtRef(baseRef: string, runGit: GitRunner = defaultGitRunner) {
  try {
    return runGit("git", ["show", `${baseRef}:apps/server/schema.graphql`]);
  } catch {
    throw new Error(
      `Unable to read apps/server/schema.graphql from ${baseRef}. Fetch the base ref and retry.`,
    );
  }
}

export async function compareSchemaContracts(previousSource: string, currentSource: string) {
  return diff(buildSchema(previousSource), buildSchema(currentSource));
}

export function formatSchemaChanges(changes: readonly Change[]) {
  if (changes.length === 0) {
    return "No GraphQL schema changes detected.\n";
  }

  return `${changes
    .map((change) => `[${change.criticality.level}] ${change.message}`)
    .join("\n")}\n`;
}

export function hasBreakingSchemaChanges(changes: readonly Change[]) {
  return changes.some((change) => change.criticality.level === CriticalityLevel.Breaking);
}
