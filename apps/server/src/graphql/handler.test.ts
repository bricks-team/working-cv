import { parse, validate } from "graphql";
import { describe, expect, it } from "vitest";
import { createGraphQLHandler, operationLimitRule } from "./handler";
import { schema } from "./schema";

describe("GraphQL request limits", () => {
  it("rejects alias amplification before execution", () => {
    const aliases = Array.from({ length: 21 }, (_, index) => `viewer${index}: viewer { id }`).join(
      "\n",
    );
    const errors = validate(schema, parse(`query Amplified { ${aliases} }`), [operationLimitRule]);

    expect(errors.map((error) => error.message)).toContain(
      "GraphQL operation has too many aliases",
    );
  });

  it("rejects oversized request bodies before creating context", async () => {
    const handler = createGraphQLHandler({});
    const response = await handler(
      new Request("https://api.working.cv/api/graphql", {
        body: "{}",
        headers: {
          "content-length": "2000001",
          "content-type": "application/json",
        },
        method: "POST",
      }),
    );

    expect(response.status).toBe(413);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("pragma")).toBe("no-cache");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("GraphQL media type boundary", () => {
  it.each([
    "application/x-www-form-urlencoded; x=application/json",
    "text/plain; x=application/json",
    "application/json, text/plain",
    `multipart/form-data; boundary=${"a".repeat(252)}`,
  ])("rejects non-JSON media type %s", async (contentType) => {
    const response = await createGraphQLHandler({})(
      new Request("https://api.working.cv/api/graphql", {
        method: "POST",
        headers: { "content-type": contentType },
        body: "query={__typename}",
      }),
    );
    expect(response.status).toBe(415);
  });

  it("rejects introspection before creating database context", async () => {
    const response = await createGraphQLHandler({})(
      new Request("https://api.working.cv/api/graphql", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: "{ __schema { queryType { name } } }" }),
      }),
    );
    const result = (await response.json()) as { errors: { message: string }[] };
    expect(result.errors.some((error) => error.message.includes("introspection"))).toBe(true);
  });
});
