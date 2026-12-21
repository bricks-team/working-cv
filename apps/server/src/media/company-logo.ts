import { requireAvatarBucket, type ServerBindings } from "~/platform/env";

const COMPANY_LOGO_ROUTE_PATTERN = /^\/company-logos\/(?<companyId>[a-z0-9]+(?:-[a-z0-9]+)*)\.svg$/;
const PUBLIC_COMPANY_LOGO_CACHE_CONTROL = "public, max-age=31536000, immutable";

export function createCompanyLogoHandler(bucket: Pick<R2Bucket, "get">) {
  return async function handleCompanyLogo(request: Request): Promise<Response> {
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

    const companyId = COMPANY_LOGO_ROUTE_PATTERN.exec(new URL(request.url).pathname)?.groups
      ?.companyId;
    if (!companyId) return new Response("Not Found", { status: 404 });

    const object = await bucket.get(`company-logos/${companyId}.svg`);
    if (!object) return new Response("Not Found", { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    if (headers.get("content-type") !== "image/svg+xml") {
      return new Response("Unsupported Media Type", { status: 415 });
    }
    headers.set("access-control-allow-origin", "*");
    headers.set("cache-control", PUBLIC_COMPANY_LOGO_CACHE_CONTROL);
    headers.set("content-security-policy", "default-src 'none'; style-src 'unsafe-inline'");
    headers.set("etag", object.httpEtag);
    headers.set("x-content-type-options", "nosniff");
    return new Response(object.body, { headers });
  };
}

export function createRuntimeCompanyLogoHandler(bindings: ServerBindings) {
  return createCompanyLogoHandler(requireAvatarBucket(bindings.AVATARS));
}
