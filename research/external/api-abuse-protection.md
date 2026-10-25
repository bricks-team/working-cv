# API abuse protection

- Reviewed: 2026-09-26

### Sources

- [Cloudflare Workers Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Cloudflare HTTP headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)
- [Cloudflare WAF Rate Limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Cloudflare Free Managed Ruleset](https://developers.cloudflare.com/waf/get-started/)
- [GraphQL Yoga CORS](https://the-guild.dev/graphql/yoga-server/docs/features/cors)
- [GraphQL Yoga CSRF Prevention](https://the-guild.dev/graphql/yoga-server/docs/features/csrf-prevention)
- [GraphQL Yoga Introspection](https://the-guild.dev/graphql/yoga-server/docs/features/introspection)

### Adopt

- The application allowlist owns GraphQL CORS. Disable Yoga CORS and keep public image wildcard access separate.
- Validate JSON media types and disable production introspection. Hidden schemas do not replace authorization.
- Rate-limit requests with Cloudflare's client IP. Apply additional authentication, OAuth, and visit limits. Reject requests when limit bindings fail.
- Session reads use the general API limit. Exclude only `GET /api/auth/get-session` from the stricter authentication limit.
- Forward incoming `CF-Connecting-IP` to session requests and set the same `x-real-ip` for same-zone Worker subrequests.
- Do not trust incoming `X-Forwarded-For` or `x-real-ip` as client identity.
- Worker limits are approximate and per data center. Use WAF and monitoring for distributed attacks, not exact billing quotas.
- The Free-plan edge rule allows 40 requests per IP per ten seconds, with a ten-second block.
- Apply it to `/api/`, `/oauth/`, and `/mcp`, without a host condition under that plan's field limits.
- WAF permits GraphQL POST and OPTIONS only. Block development login and unused tool paths with blocking responses rather than HTML challenges.
- Enable zone HTTPS enforcement. Preserve Cloudflare's managed rules and DDoS protection.
- Bound bytes while reading bodies. Bound parsing and expanded-fragment cost before GraphQL execution.

### Do Not Adopt

- Do not treat CORS, Origin, or User-Agent checks as sufficient abuse protection.
- Do not use process memory or D1 write counters as a global Worker rate limiter.

### Provenance

- The original review used official configuration and limitation documentation without copying examples or assets.
- IP forwarding assumes web and API Workers share a Cloudflare zone. Cross-zone subrequests use a fixed address.
- Local Miniflare strips `CF-Connecting-IP` on outbound fetch. Local headers do not prove production visitor separation.

### Local Evidence

- `apps/server/src/request-security.ts`
- `apps/server/src/request-security.test.ts`
- `apps/web/src/lib/session.functions.ts`
- `apps/web/src/lib/session.functions.test.ts`
- `apps/web/e2e/privacy-flows.spec.ts`
- `apps/server/src/request-body.ts`
- `apps/server/src/graphql/request-limits.ts`
- `apps/server/src/graphql/handler.ts`
- `apps/server/src/cors.ts`
- `apps/server/wrangler.jsonc`
