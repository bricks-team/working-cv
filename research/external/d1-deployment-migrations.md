# D1 deployment migrations

- Reviewed: 2026-09-26

## Sources

- [Cloudflare D1: Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/)
- [Cloudflare D1: Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare D1: Migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Cloudflare D1: Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)

## Adopt

A migration ledger alone cannot establish that remote tables and indexes match the expected baseline.

## Do Not Adopt

Pull-request CI has no authority to modify production D1.

## Provenance

- Official Cloudflare documentation establishes migration ordering and noninteractive application.
- The schema inventory check compares deployed tables and columns against the schema produced by local migrations.

## Local Evidence

- `apps/server/package.json`
- `apps/server/scripts/check-d1-migration-baseline.mjs`
- `apps/server/scripts/check-d1-schema-inventory.mjs`
- `apps/server/scripts/lib/d1-schema-inventory.mjs`
- `apps/server/scripts/verify-remote-data.ts`
- `apps/server/scripts/lib/data-verification-protocol.ts`
