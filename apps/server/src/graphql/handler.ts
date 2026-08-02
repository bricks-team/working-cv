import { createYoga } from "graphql-yoga";
import type { ServerBindings } from "~/env";
import { createContext } from "./context";
import { schema } from "./schema";

const ALLOWED_METHODS = "POST, OPTIONS";

function methodNotAllowed(): Response {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: ALLOWED_METHODS },
  });
}

function isJsonRequest(request: Request): boolean {
  return request.headers.get("content-type")?.toLowerCase().includes("application/json") ?? false;
}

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
    fetchAPI: { Response },
  });

  return (request: Request): Response | Promise<Response> => {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { Allow: ALLOWED_METHODS },
      });
    }
    if (request.method !== "POST") {
      return methodNotAllowed();
    }
    if (!isJsonRequest(request)) {
      return new Response("Unsupported Media Type", {
        status: 415,
        headers: { Allow: ALLOWED_METHODS },
      });
    }
    return handleRequest(request, {});
  };
}
