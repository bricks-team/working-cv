import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { schema } from "../src/graphql/schema";
import { printSchemaContract } from "../src/graphql/schema-output";

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, "../schema.graphql");

writeFileSync(outPath, printSchemaContract(schema), "utf8");
process.stdout.write(`Wrote ${outPath}\n`);
