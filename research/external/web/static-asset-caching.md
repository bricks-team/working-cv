# Static asset caching

- Reviewed: 2026-09-26

### Sources

- [developers.cloudflare.com headers](https://developers.cloudflare.com/workers/static-assets/headers/)

### Adopt

- Cache content-hashed JavaScript, CSS, and fonts under /assets/ for one year without revalidation. Changed content receives a new URL.
- Set this policy in the Cloudflare Static Assets `_headers` file. Check that the build output includes it.

### Do Not Adopt

- Do not apply this rule to HTML, APIs, public CVs, or account images. Workers own revocation and session-specific cache boundaries.
- Do not add unhashed files directly under /assets/.

### Provenance

- Adopt documented fingerprinted-asset caching and static-header contracts only. No external implementation or assets are copied.

### Local Evidence

- `apps/web/public/_headers`
- `apps/web/scripts/verify-cloudflare-build.mjs`
- `apps/web/src/lib/security-headers.ts`
