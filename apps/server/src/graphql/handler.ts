import {
  GraphQLError,
  NoSchemaIntrospectionCustomRule,
  type ASTVisitor,
  type ValidationContext,
} from "graphql";
import { createYoga, type Plugin } from "graphql-yoga";
import type { ServerBindings } from "~/platform/env";
import { readBoundedBody, RequestBodyTooLargeError } from "~/platform/http/request-body";
import { createContext } from "./context";
import { schema } from "./schema";
import { checkGraphQLRequest } from "./request-limits";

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
  return (
    request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ===
    "application/json"
  );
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
    addValidationRule(NoSchemaIntrospectionCustomRule);
  },
} satisfies Plugin;

export function createGraphQLHandler(bindings: ServerBindings) {
  const { handleRequest } = createYoga({
    schema,
    cors: false,
    context: ({ request }) => createContext(bindings, request.headers),
    graphqlEndpoint: "/api/graphql",
    graphiql: false,
    landingPage: false,
    logging: false,
    requestId: false,
    maskedErrors: true,
    batching: false,
    multipart: false,
    plugins: [operationLimitPlugin],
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
    let body: string;
    try {
      body = await readBoundedBody(request, MAX_GRAPHQL_REQUEST_BYTES);
    } catch (error) {
      if (error instanceof RequestBodyTooLargeError) {
        return secureResponse(new Response("Payload Too Large", { status: 413 }));
      }
      return secureResponse(new Response("Bad Request", { status: 400 }));
    }
    try {
      checkGraphQLRequest(JSON.parse(body));
    } catch {
      return secureResponse(
        Response.json(
          { errors: [{ message: "Invalid or excessive GraphQL request" }] },
          { status: 400 },
        ),
      );
    }
    const response = await handleRequest(new Request(request, { body, method: "POST" }), {});
    return secureResponse(response);
  };
}
