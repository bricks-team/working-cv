# Database

## Target

Persist accounts, encrypted private CV envelopes, public CV snapshots, recovery-key wrappers, and
username redirects in Cloudflare D1 through Drizzle.

## Context

- Schema: [`apps/server/src/db/schema.ts`](../../apps/server/src/db/schema.ts).
- DB client: [`apps/server/src/db/index.ts`](../../apps/server/src/db/index.ts).
- Migrations: [`apps/server/drizzle`](../../apps/server/drizzle).
- Drizzle config: [`apps/server/drizzle.config.ts`](../../apps/server/drizzle.config.ts).
- Encrypted document table: `encrypted_cv_document`.
- Public snapshot table: `public_cv`.
- Recovery wrapper table: `account_recovery_key`.
- Username redirect table: `username_redirect`.

## Contract

- User-owned records cascade on account deletion and are scoped by `userId`.
- Private CV content is stored in `encrypted_cv_document` as ciphertext, nonce, algorithm, schema
  version, and envelope version.
- Public CV content is stored in `public_cv` only after an explicit publish operation.
- Account recovery stores an AES-GCM wrapper for the document key; `ACCOUNT_RECOVERY_KEK` remains
  outside D1.
- A username change stores the previous username with a 30-day expiry so public routes can resolve
  a canonical username.
- Drizzle migrations under `apps/server/drizzle` are the active D1 schema mechanism. Schema changes
  generate and commit additive migration SQL and metadata.

## Done

- Data access preserves ownership boundaries and encrypted/private/public storage boundaries.
- `db:migrate:local` applies migrations to local D1. `db:migrate:remote` is reserved for an
  explicitly authorized deployment.

## Verification

- Run `yarn workspace @working-cv/server test:integration`.
- For schema changes, run `yarn workspace @working-cv/server db:generate` and
  inspect the generated migration.
