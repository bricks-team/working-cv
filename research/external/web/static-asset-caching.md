# Static asset caching

- Reviewed: 2026-09-26

## Sources

- [developers.cloudflare.com headers](https://developers.cloudflare.com/workers/static-assets/headers/)

## Adopt

- Use long-lived caching only for fingerprinted assets. Changed bytes must receive a new URL.

## Do Not Adopt

- Do not apply this rule to HTML, APIs, public CVs, or account images. Workers own revocation and session-specific cache boundaries.
- Do not add unhashed files directly under /assets/.

## Provenance

- Adopt documented fingerprinted-asset caching and static-header contracts only. No external implementation or assets are copied.

## Local Evidence

- `apps/web/public/_headers`
- `apps/web/scripts/verify-cloudflare-build.mjs`
- `apps/web/src/lib/security-headers.ts`
