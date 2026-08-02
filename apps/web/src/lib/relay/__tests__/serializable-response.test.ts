import type { GraphQLResponse, GraphQLSingularResponse } from "relay-runtime";
import { describe, expect, it } from "vitest";
import { toSerializableGraphQLResponse } from "../serializable-response";

function isGraphQLResponseArray(
  response: GraphQLResponse,
): response is readonly GraphQLSingularResponse[] {
  return Array.isArray(response);
}

function expectSingularResponse(response: GraphQLResponse): GraphQLSingularResponse {
  if (isGraphQLResponseArray(response)) {
    throw new Error("Expected a singular GraphQL response");
  }

  return response;
}

describe("toSerializableGraphQLResponse", () => {
  it("returns plain objects when GraphQL execution returns null-prototype data", () => {
    const viewer = Object.assign(Object.create(null), {
      id: "Cv:debug-user",
    });
    const data = Object.assign(Object.create(null), { viewer });

    const result = expectSingularResponse(toSerializableGraphQLResponse({ data }));

    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    if (!result.data) {
      throw new Error("Expected GraphQL response data");
    }

    expect(Object.getPrototypeOf(result.data)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(result.data.viewer)).toBe(Object.prototype);
  });
});
