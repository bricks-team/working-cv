const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const DEFAULT_ALLOWED_HEADERS = "Content-Type, Authorization";

export interface CorsPolicy {
  origins: ReadonlySet<string>;
}

export function createCorsPolicy(origins: string): CorsPolicy {
  return {
    origins: new Set(
      origins
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),
  };
}

function responseWithCors(request: Request, response: Response, policy: CorsPolicy): Response {
  const { pathname } = new URL(request.url);
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    ["/avatars/", "/cv-images/", "/company-logos/"].some((prefix) => pathname.startsWith(prefix)) &&
    response.headers.get("access-control-allow-origin") === "*" &&
    !response.headers.has("access-control-allow-credentials")
  )
    return response;
  const headers = new Headers(response.headers);
  const corsHeaders = Array.from(headers.keys()).filter((name) =>
    name.startsWith("access-control-"),
  );
  for (const name of corsHeaders) headers.delete(name);
  const origin = request.headers.get("origin");
  if (!origin || !policy.origins.has(origin)) {
    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  }

  headers.set("access-control-allow-origin", origin);
  headers.set("access-control-allow-credentials", "true");
  headers.append("vary", "Origin");
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

export function handleCors(request: Request, policy: CorsPolicy): Response | null {
  if (request.method !== "OPTIONS") {
    return null;
  }

  const origin = request.headers.get("origin");
  if (!origin || !policy.origins.has(origin)) {
    return new Response(null, { status: 403 });
  }

  const requestedHeaders = request.headers.get("access-control-request-headers");
  const headers = new Headers({
    "access-control-allow-credentials": "true",
    "access-control-allow-methods": ALLOWED_METHODS,
    "access-control-allow-headers": requestedHeaders ?? DEFAULT_ALLOWED_HEADERS,
    "access-control-allow-origin": origin,
    vary: "Origin",
  });
  return new Response(null, { headers, status: 204 });
}

export function withCors(request: Request, response: Response, policy: CorsPolicy): Response {
  return responseWithCors(request, response, policy);
}
