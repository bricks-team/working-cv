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
