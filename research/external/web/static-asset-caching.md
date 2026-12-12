# Static asset caching

- Reviewed: 2026-09-26

## Sources

- [developers.cloudflare.com headers](https://developers.cloudflare.com/workers/static-assets/headers/)

## Adopt

Only content-addressed URLs can safely outlive a deployment without revalidation.

## Do Not Adopt

HTML, APIs, public CVs and account images require revocation or session-specific cache behavior.

## Provenance

- Adopt documented fingerprinted-asset caching and static-header contracts only. No external implementation or assets are copied.

## Local Evidence

- `apps/web/public/_headers`
- `apps/web/scripts/verify-cloudflare-build.mjs`
- `apps/web/src/lib/security-headers.ts`
