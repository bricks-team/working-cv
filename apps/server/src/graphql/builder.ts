import SchemaBuilder from "@pothos/core";
import RelayPlugin from "@pothos/plugin-relay";
import type { GraphQLContext } from "./context";

export const builder = new SchemaBuilder<{
  Context: GraphQLContext;
}>({
  plugins: [RelayPlugin],
  relay: {
    clientMutationId: "omit",
  },
});
