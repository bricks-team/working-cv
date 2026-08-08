# Database

## Target

Persist accounts, encrypted private CV envelopes, public CV snapshots, and recovery-key wrappers in
Cloudflare D1 through Drizzle.

## Context

- Schema: [`apps/server/src/db/schema.ts`](../../apps/server/src/db/schema.ts).
- DB client: [`apps/server/src/db/index.ts`](../../apps/server/src/db/index.ts).
- Migrations: [`apps/server/drizzle`](../../apps/server/drizzle).
- Drizzle config: [`apps/server/drizzle.config.ts`](../../apps/server/drizzle.config.ts).
- Encrypted document table: `encrypted_cv_document`.
- Public snapshot table: `public_cv`.
- Recovery wrapper table: `account_recovery_key`.

## Contract

- User-owned records cascade on account deletion and are scoped by `userId`.
- Private CV content is stored in `encrypted_cv_document` as ciphertext, nonce, algorithm, schema
  version, and envelope version.
- Public CV content is stored in `public_cv` only after an explicit publish operation.
- Account recovery stores an AES-GCM wrapper for the document key; `ACCOUNT_RECOVERY_KEK` remains
  outside D1.
- A username change updates the owner record directly. Previous usernames are not retained.
- Drizzle migrations under `apps/server/drizzle` are the active D1 schema mechanism.

## Done

- Data access preserves ownership boundaries and encrypted/private/public storage boundaries.
- `db:migrate:local` applies migrations to local D1. `db:migrate:remote` is reserved for an
  explicitly authorized deployment.

## Verification

- Run `yarn workspace @working-cv/server test:integration`.
- For schema changes, run `yarn workspace @working-cv/server db:generate` and
  inspect the generated migration.
