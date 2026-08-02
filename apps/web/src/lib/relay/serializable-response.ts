import type { GraphQLResponse } from "relay-runtime";

export function toSerializableGraphQLResponse(response: GraphQLResponse): GraphQLResponse {
  const serialized = JSON.stringify(response);
  if (serialized === undefined) {
    return { data: null, extensions: {} };
  }
  const plainResponse: GraphQLResponse = JSON.parse(serialized);
  return plainResponse;
}
