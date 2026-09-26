import {
  GraphQLError,
  Kind,
  OperationTypeNode,
  parse,
  visit,
  type DocumentNode,
  type SelectionSetNode,
} from "graphql";

const LIST_COST: Record<string, number> = {
  history: 50,
  savedVersions: 20,
  connections: 100,
  nodes: 20,
  companies: 8,
  schools: 8,
  recentCvs: 24,
  items: 24,
  days: 30,
  hours: 720,
  breakdown: 100,
};

function checkVariables(value: unknown, depth = 0): void {
  if (depth > 12) throw new GraphQLError("GraphQL variables are too deeply nested");
  if (Array.isArray(value)) {
    if (value.length > 20) throw new GraphQLError("GraphQL input list is too large");
    for (const item of value) checkVariables(item, depth + 1);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) checkVariables(item, depth + 1);
  }
}

export function checkGraphQLRequest(payload: unknown): DocumentNode {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new GraphQLError("Expected a single GraphQL request");
  }
  const { query, variables } = payload as { query?: unknown; variables?: unknown };
  if (typeof query !== "string") throw new GraphQLError("Expected a GraphQL query");
  checkVariables(variables);
  const document = parse(query, { maxTokens: 2_000 });
  visit(document, {
    ListValue(node) {
      if (node.values.length > 20) throw new GraphQLError("GraphQL input list is too large");
    },
  });
  const fragments = new Map(
    document.definitions.flatMap((definition) =>
      definition.kind === Kind.FRAGMENT_DEFINITION
        ? [[definition.name.value, definition.selectionSet] as const]
        : [],
    ),
  );
  let cost = 0;
  let mutationFields = 0;
  const walk = (
    selectionSet: SelectionSetNode,
    depth: number,
    multiplier: number,
    path: Set<string>,
    mutationRoot = false,
  ) => {
    if (depth > 12) throw new GraphQLError("GraphQL operation is too deeply nested");
    for (const selection of selectionSet.selections) {
      cost += multiplier;
      if (cost > 5_000) throw new GraphQLError("GraphQL operation is too expensive");
      if (selection.kind === Kind.FRAGMENT_SPREAD) {
        const name = selection.name.value;
        if (path.has(name)) throw new GraphQLError("GraphQL fragment cycle is not allowed");
        const fragment = fragments.get(name);
        if (fragment) walk(fragment, depth, multiplier, new Set([...path, name]), mutationRoot);
      } else if (selection.kind === Kind.INLINE_FRAGMENT) {
        walk(selection.selectionSet, depth, multiplier, path, mutationRoot);
      } else {
        if (mutationRoot && ++mutationFields > 1)
          throw new GraphQLError("Only one mutation field is allowed per request");
        for (const argument of selection.arguments ?? []) {
          if (argument.value.kind === Kind.LIST && argument.value.values.length > 20) {
            throw new GraphQLError("GraphQL input list is too large");
          }
        }
        if (["document", "publicSnapshot"].includes(selection.name.value)) cost += 100 * multiplier;
        if (cost > 5_000) throw new GraphQLError("GraphQL operation is too expensive");
        if (selection.selectionSet) {
          walk(
            selection.selectionSet,
            depth + 1,
            multiplier * (LIST_COST[selection.name.value] ?? 1),
            path,
          );
        }
      }
    }
  };
  for (const definition of document.definitions) {
    if (definition.kind === Kind.OPERATION_DEFINITION)
      walk(
        definition.selectionSet,
        1,
        1,
        new Set(),
        definition.operation === OperationTypeNode.MUTATION,
      );
  }
  return document;
}
