import type { ServerBindings } from "~/platform/env";
import { createCorsPolicy, withCors } from "./cors";

function rejection(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "cache-control": "no-store", "retry-after": "60" },
  });
}

export async function checkRequestSecurity(
  request: Request,
  bindings: ServerBindings,
): Promise<Response | null> {
  const url = new URL(request.url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    !local &&
    typeof bindings.BETTER_AUTH_URL === "string" &&
    url.origin !== new URL(bindings.BETTER_AUTH_URL).origin
  ) {
    return new Response("Not Found", { status: 404 });
  }
  const ip = request.headers.get("cf-connecting-ip") ?? (local ? "local" : null);
  const origins = createCorsPolicy(
    typeof bindings.WEB_ORIGINS === "string" ? bindings.WEB_ORIGINS : "",
  );
  const finish = (response: Response) => withCors(request, response, origins);
  if (!ip) return finish(rejection(403, "Forbidden"));
  if (url.pathname === "/api/dev/login" && !local)
    return new Response("Not Found", { status: 404 });
  const origin = request.headers.get("origin");
  if (url.pathname.startsWith("/api/") && origin && !origins.origins.has(origin)) {
    return finish(rejection(403, "Forbidden"));
  }
  const limiters = [bindings.API_RATE_LIMITER];
  if (["/api/cv-views", "/api/events"].includes(url.pathname))
    limiters.push(bindings.TELEMETRY_RATE_LIMITER);
  const sessionRead = request.method === "GET" && url.pathname === "/api/auth/get-session";
  if (url.pathname.startsWith("/oauth/") || (url.pathname.startsWith("/api/auth/") && !sessionRead))
    limiters.push(bindings.AUTH_RATE_LIMITER);
  try {
    if (limiters.some((limiter) => !limiter)) return finish(rejection(503, "Service Unavailable"));
    const results = await Promise.all(
      limiters.map((limiter) => {
        if (!limiter) throw new Error("Missing rate limiter");
        return limiter.limit({ key: ip });
      }),
    );
    if (results.some((result) => !result.success))
      return finish(rejection(429, "Too Many Requests"));
  } catch {
    return finish(rejection(503, "Service Unavailable"));
  }
  return null;
}
