import { requireAvatarBucket, type ServerBindings } from "./env";

const COMPANY_LOGO_ROUTE_PATTERN = /^\/company-logos\/([a-z0-9]+(?:-[a-z0-9]+)*)\.svg$/;
const PUBLIC_COMPANY_LOGO_CACHE_CONTROL = "public, max-age=31536000, immutable";

export function companyLogoObjectKey(companyId: string): string {
  return `company-logos/${companyId}.svg`;
}

export function createCompanyLogoHandler(bucket: Pick<R2Bucket, "get">) {
  return async function handleCompanyLogo(request: Request): Promise<Response> {
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

    const match = COMPANY_LOGO_ROUTE_PATTERN.exec(new URL(request.url).pathname);
    const companyId = match?.[1];
    if (!companyId) return new Response("Not Found", { status: 404 });

    const object = await bucket.get(companyLogoObjectKey(companyId));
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
