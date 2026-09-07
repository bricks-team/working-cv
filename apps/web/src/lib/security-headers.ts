import { STATIC_PATHS } from "~/lib/seo-routes";

function contentSecurityPolicy(requestUrl?: string): string {
  const hostname = requestUrl ? new URL(requestUrl).hostname : null;
  const localConnections =
    hostname === "localhost" || hostname === "127.0.0.1"
      ? " http://localhost:* http://127.0.0.1:*"
      : "";
  return [
    "default-src 'self'",
    "base-uri 'self'",
    `connect-src 'self' https://api.working.cv https://api.github.com${localConnections}`,
    "font-src 'self' data:",
    "form-action 'self' https://api.working.cv",
    "frame-ancestors 'none'",
    `img-src 'self' data: blob: https://api.working.cv${localConnections}`,
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "worker-src 'self' blob:",
  ].join("; ");
}

const CACHEABLE_PATHS = new Set<string>([...STATIC_PATHS, "/robots.txt", "/sitemap.xml"]);

/**
 * A CV can be unpublished and a share link can be revoked, so any page that may
 * carry one must never be answered from a shared or browser cache. Signed-in
 * pages get the same treatment because they are specific to one person.
 */
function isRevocableDocument(requestUrl?: string): boolean {
  if (!requestUrl) return false;
  const { pathname } = new URL(requestUrl);
  return !CACHEABLE_PATHS.has(pathname) && !pathname.startsWith("/assets/");
}

function preventHtmlTransforms(headers: Headers) {
  if (!headers.get("content-type")?.toLowerCase().startsWith("text/html")) return;
  const cacheControl = headers.get("cache-control");
  if (cacheControl?.split(",").some((directive) => directive.trim() === "no-transform")) return;
  headers.set("cache-control", cacheControl ? `${cacheControl}, no-transform` : "no-transform");
}

export function applyWebSecurityHeaders(response: Response, requestUrl?: string): Response {
  const secured = new Response(response.body, response);
  secured.headers.set("content-security-policy", contentSecurityPolicy(requestUrl));
  secured.headers.set("permissions-policy", "camera=(), geolocation=(), microphone=()");
  secured.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  secured.headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  secured.headers.set("x-content-type-options", "nosniff");
  secured.headers.set("x-frame-options", "DENY");
  if (isRevocableDocument(requestUrl)) secured.headers.set("cache-control", "no-store");
  preventHtmlTransforms(secured.headers);
  return secured;
}
