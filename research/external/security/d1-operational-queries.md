# D1 operational queries

- Reviewed: 2026-09-26

### Sources

- [Cloudflare D1 Query API](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/)
- [developers.cloudflare.com general](https://developers.cloudflare.com/workers/wrangler/commands/general/)

### Adopt

- Remote rotation separates SQL from parameters through the D1 Query API. Returned rows establish compare-and-update success.
- Read Wrangler authentication inside the child process and suppress credential output and disk logs.
- Resolve the target database from repository configuration. Require an explicit account selection when multiple accounts exist.
- Match previous ciphertext and version before updating. Keep documents and tokens out of diagnostics.

### Do Not Adopt

- Remote import statistics are not SELECT or RETURNING rows.
- Do not put document bodies in command arguments or remote SQL literals.
- Local Wrangler uses restricted temporary SQL files. Runtime requests retain D1 bindings; only operational scripts use REST.

### Provenance

- Official API schemas and authentication documentation establish request and response behavior.
- Verify logging against installed Wrangler and regression tests. No external implementation is copied.

### Local Evidence

- `apps/server/scripts/lib/remote-d1-query.ts`
- `apps/server/scripts/lib/remote-d1-query.test.ts`
- `apps/server/scripts/encrypt-private-cv-documents.ts`
- `apps/server/scripts/lib/rotate-cv-documents.test.ts`
