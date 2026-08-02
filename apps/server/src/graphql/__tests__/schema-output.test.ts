import { buildSchema } from "graphql";
import { describe, expect, it } from "vitest";
import { printSchemaContract } from "../schema-output";

describe("printSchemaContract", () => {
  it("sorts types and fields and ends with one newline", () => {
    const schema = buildSchema(`
      type Zebra {
        zebra: String
        apple: String
      }

      type Query {
        zebra: Zebra
        apple: String
      }
    `);

    expect(printSchemaContract(schema)).toBe(
      [
        "type Query {",
        "  apple: String",
        "  zebra: Zebra",
        "}",
        "",
        "type Zebra {",
        "  apple: String",
        "  zebra: String",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("does not mutate the source schema while sorting its output", () => {
    const schema = buildSchema("type Query { ping: String }");
    const before = schema.getTypeMap().Query;

    printSchemaContract(schema);

    expect(schema.getTypeMap().Query).toBe(before);
  });
});
