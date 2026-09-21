import { describe, expect, it } from "vitest";
import { checkGraphQLRequest } from "./request-limits";

describe("GraphQL execution budgets", () => {
  it("rejects multiple writes hidden in fragments", () => {
    expect(() =>
      checkGraphQLRequest({
        query:
          "mutation { ...Writes } fragment Writes on Mutation { a: unpublishCv { id } b: unpublishCv { id } }",
      }),
    ).toThrow("one mutation");
  });
  it("rejects repeated fragment expansion even when the document is short", () => {
    const fragments = Array.from(
      { length: 15 },
      (_, index) =>
        `fragment F${index} on Cv { ${index === 14 ? "id" : `...F${index + 1} ...F${index + 1}`} }`,
    ).join("\n");
    expect(() => checkGraphQLRequest({ query: `{ viewer { ...F0 } } ${fragments}` })).toThrow(
      "expensive",
    );
  });
  it("rejects fragment cycles without recursion overflow", () => {
    expect(() =>
      checkGraphQLRequest({ query: "{ viewer { ...Loop } } fragment Loop on Cv { ...Loop }" }),
    ).toThrow("cycle");
  });
  it("limits lists supplied through variables, literals and defaults", () => {
    const ids = Array.from({ length: 21 }, (_, index) => String(index));
    expect(() =>
      checkGraphQLRequest({
        query: "query($ids:[ID!]!) { nodes(ids:$ids) { id } }",
        variables: { ids },
      }),
    ).toThrow("list");
    expect(() =>
      checkGraphQLRequest({
        query: `query($ids:[ID!]=${JSON.stringify(ids)}) { nodes(ids:$ids) { id } }`,
      }),
    ).toThrow("list");
    expect(() =>
      checkGraphQLRequest({ query: `{ nodes(ids:${JSON.stringify(ids)}) { id } }` }),
    ).toThrow("list");
  });
  it("accounts for list result amplification", () => {
    expect(() =>
      checkGraphQLRequest({
        query: `{ nodes(ids:["id"]) { ... on Cv { viewStats { hours { hour views uniques } } } } }`,
      }),
    ).toThrow("expensive");
  });
  it("allows a normal insights request", () => {
    expect(() =>
      checkGraphQLRequest({
        query:
          "{ viewer { id viewStats { days { day views uniques } hours { hour views uniques } totalViews windowUniques } } }",
      }),
    ).not.toThrow();
  });
  it("limits parser work before validation", () => {
    expect(() => checkGraphQLRequest({ query: `{ ${"__typename ".repeat(2_001)} }` })).toThrow(
      "tokens",
    );
  });
});
