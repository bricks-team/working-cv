import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  compareSchemaContracts,
  formatSchemaChanges,
  hasBreakingSchemaChanges,
  readSchemaAtRef,
  resolveSchemaBaseRef,
} from "./lib/schema-contract";

const here = dirname(fileURLToPath(import.meta.url));

async function main() {
  const baseRef = resolveSchemaBaseRef(process.argv.slice(2), process.env);
  const previousSource = readSchemaAtRef(baseRef);
  const currentSource = readFileSync(resolve(here, "../schema.graphql"), "utf8");
  const changes = await compareSchemaContracts(previousSource, currentSource);

  process.stdout.write(`GraphQL schema changes against ${baseRef}:\n`);
  process.stdout.write(formatSchemaChanges(changes));

  if (hasBreakingSchemaChanges(changes)) {
    throw new Error("Breaking GraphQL schema changes are not allowed.");
  }
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
