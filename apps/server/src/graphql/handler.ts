import { GraphQLError, type ASTVisitor, type ValidationContext } from "graphql";
import { createYoga, type Plugin } from "graphql-yoga";
import type { ServerBindings } from "~/env";
import { createContext } from "./context";
import { schema } from "./schema";

const ALLOWED_METHODS = "POST, OPTIONS";
const MAX_GRAPHQL_ALIASES = 20;
const MAX_GRAPHQL_REQUEST_BYTES = 2_000_000;
const MAX_GRAPHQL_SELECTIONS = 100;

function methodNotAllowed(): Response {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: ALLOWED_METHODS },
  });
}

function secureResponse(response: Response): Response {
  const secured = new Response(response.body, response);
  secured.headers.set("cache-control", "private, no-store");
  secured.headers.set("pragma", "no-cache");
  secured.headers.set("x-content-type-options", "nosniff");
  return secured;
}

function isJsonRequest(request: Request): boolean {
  return request.headers.get("content-type")?.toLowerCase().includes("application/json") ?? false;
}

export function operationLimitRule(context: ValidationContext): ASTVisitor {
  let aliases = 0;
  let selections = 0;
  let reportedAliasLimit = false;
  let reportedSelectionLimit = false;

  const countSelection = () => {
    selections += 1;
    if (selections > MAX_GRAPHQL_SELECTIONS && !reportedSelectionLimit) {
      reportedSelectionLimit = true;
      context.reportError(new GraphQLError("GraphQL operation has too many selections"));
    }
  };

  return {
    Field(node) {
      countSelection();
      if (node.alias) {
        aliases += 1;
        if (aliases > MAX_GRAPHQL_ALIASES && !reportedAliasLimit) {
          reportedAliasLimit = true;
          context.reportError(new GraphQLError("GraphQL operation has too many aliases"));
        }
      }
    },
    FragmentSpread: countSelection,
    InlineFragment: countSelection,
  };
}

const operationLimitPlugin = {
  onValidate({ addValidationRule }) {
    addValidationRule(operationLimitRule);
  },
} satisfies Plugin;

export function createGraphQLHandler(bindings: ServerBindings) {
  const { handleRequest } = createYoga({
    schema,
    context: ({ request }) => createContext(bindings, request.headers),
    graphqlEndpoint: "/api/graphql",
    graphiql: false,
    landingPage: false,
    maskedErrors: true,
    batching: false,
    multipart: false,
    plugins: [operationLimitPlugin],
    fetchAPI: { Response },
  });

  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") {
      return secureResponse(
        new Response(null, {
          status: 204,
          headers: { Allow: ALLOWED_METHODS },
        }),
      );
    }
    if (request.method !== "POST") {
      return secureResponse(methodNotAllowed());
    }
    if (!isJsonRequest(request)) {
      return secureResponse(
        new Response("Unsupported Media Type", {
          status: 415,
          headers: { Allow: ALLOWED_METHODS },
        }),
      );
    }
    const contentLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_GRAPHQL_REQUEST_BYTES) {
      return secureResponse(new Response("Payload Too Large", { status: 413 }));
    }
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_GRAPHQL_REQUEST_BYTES) {
      return secureResponse(new Response("Payload Too Large", { status: 413 }));
    }
    const response = await handleRequest(new Request(request, { body, method: "POST" }), {});
    return secureResponse(response);
  };
}
