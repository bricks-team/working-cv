# API abuse protection

- Reviewed: 2026-09-26

## Sources

- [Cloudflare Workers Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Cloudflare HTTP headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)
- [Cloudflare WAF Rate Limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Cloudflare Free Managed Ruleset](https://developers.cloudflare.com/waf/get-started/)
- [GraphQL Yoga CORS](https://the-guild.dev/graphql/yoga-server/docs/features/cors)
- [GraphQL Yoga CSRF Prevention](https://the-guild.dev/graphql/yoga-server/docs/features/csrf-prevention)
- [GraphQL Yoga Introspection](https://the-guild.dev/graphql/yoga-server/docs/features/introspection)

## Adopt

CORS governs browser access. It cannot replace limits on request volume or query cost.

## Do Not Adopt

Process memory and D1 writes are not global Worker rate limiters.

## Provenance

- The original review used official configuration and limitation documentation without copying examples or assets.
- IP forwarding assumes web and API Workers share a Cloudflare zone. Cross-zone subrequests use a fixed address.
- Local Miniflare strips `CF-Connecting-IP` on outbound fetch. Local headers do not prove production visitor separation.

## Local Evidence

- `apps/server/src/request-security.ts`
- `apps/web/src/lib/session.functions.ts`
- `apps/server/src/request-body.ts`
- `apps/server/src/graphql/request-limits.ts`
- `apps/server/src/graphql/handler.ts`
- `apps/server/src/cors.ts`
- `apps/server/wrangler.jsonc`
