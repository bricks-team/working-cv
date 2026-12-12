# D1 operational queries

- Reviewed: 2026-09-26

## Sources

- [Cloudflare D1 Query API](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/)
- [developers.cloudflare.com general](https://developers.cloudflare.com/workers/wrangler/commands/general/)

## Adopt

Bound parameters keep private payloads out of command arguments. Concurrent changes can invalidate a rotation read.

## Do Not Adopt

Import statistics are not query results. Command arguments and SQL literals can expose document bodies.

## Provenance

- Official API schemas and authentication documentation establish request and response behavior.
- Verify logging against installed Wrangler and regression tests. No external implementation is copied.

## Local Evidence

- `apps/server/scripts/lib/remote-d1-query.ts`
- `apps/server/scripts/encrypt-private-cv-documents.ts`
