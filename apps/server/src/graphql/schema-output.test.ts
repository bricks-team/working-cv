import { buildSchema } from "graphql";
import { describe, expect, it } from "vitest";
import { printSchemaContract } from "./schema-output";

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
});
