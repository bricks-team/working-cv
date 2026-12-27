export async function imageResponse(
  request: Request,
  bucket: Pick<R2Bucket, "get">,
  key: string,
  cacheControl: string,
): Promise<Response> {
  const etag = `"${key.slice(key.lastIndexOf("/") + 1)}"`;
  const ifNoneMatch = request.headers.get("if-none-match");
  const unchanged =
    ifNoneMatch === "*" ||
    ifNoneMatch?.split(",").some((tag) => tag.trim().replace(/^W\//, "") === etag);
  const object = unchanged ? null : await bucket.get(key);
  if (!unchanged && !object) return new Response("Not Found", { status: 404 });

  const headers = new Headers();
  object?.writeHttpMetadata(headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("cache-control", cacheControl);
  headers.set("etag", etag);
  headers.set("x-content-type-options", "nosniff");
  return new Response(object?.body, { headers, status: unchanged ? 304 : 200 });
}
