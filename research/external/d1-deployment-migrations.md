# D1 deployment migrations

- Reviewed: 2026-09-26

### Sources

- [Cloudflare D1: Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/)
- [Cloudflare D1: Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare D1: Migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Cloudflare D1: Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)

### Adopt

- Apply pending remote migrations before deploying the server. Preserve ordered migrations and verify the remote baseline before applying them.
- Replace a baseline only during an explicitly authorized remote D1 transition.
- Verify exact owned table, index, trigger, and column inventory after migration.
- Page remote verification by five documents or 100 images to respect the paid D1 limit of 1,000 queries per invocation.
- Deduplicate image checks within a request. Every page must succeed before deployment.
- Process at most 25 image cleanup entries sequentially per cron invocation. Account image quotas do not replace invocation budgets.
- Verify stored documents and images before deployment. Schema and row counts do not establish content preservation.
- Time Travel overwrites the operational database in place. Use a separately collected isolated backup for comparison.
- Keep static regression checks for SQL that differs between local and remote D1.

### Do Not Adopt

- Do not modify production D1 from pull-request CI.
- Do not depend on binding names or repair schemas manually after deployment.

### Provenance

- Official Cloudflare documentation establishes migration ordering and noninteractive application.
- Drizzle schema and integration tests own local table and column contracts.

### Local Evidence

- `apps/server/package.json`
- `apps/server/scripts/check-d1-migration-baseline.mjs`
- `apps/server/scripts/check-d1-schema-inventory.mjs`
- `apps/server/scripts/lib/d1-migrations.test.mjs`
- `apps/server/scripts/lib/d1-schema-inventory.mjs`
- `apps/server/scripts/verify-remote-data.ts`
- `apps/server/scripts/lib/data-verification-worker.test.ts`
- `apps/server/scripts/lib/data-verification-protocol.ts`
- `apps/server/src/cv-image-lifecycle.test.ts`
- `apps/server/src/media-write.test.ts`
