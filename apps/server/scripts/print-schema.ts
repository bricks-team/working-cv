import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { schema } from "../src/graphql/schema";
import { printSchemaContract } from "../src/graphql/schema-output";

const { values } = parseArgs({ options: { check: { type: "boolean" } } });
const outPath = resolve(import.meta.dirname, "../schema.graphql");
const contract = printSchemaContract(schema);

if (values.check) {
  if (readFileSync(outPath, "utf8") !== contract) throw new Error("schema.graphql is out of date");
} else {
  writeFileSync(outPath, contract, "utf8");
  console.log(`Wrote ${outPath}`);
}
