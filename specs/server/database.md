# Database

## Target

Persist account records, encrypted private CV envelopes, public CV snapshots, and
legacy migration records in Cloudflare D1 through Drizzle.

## Context

- Schema: `apps/server/src/db/schema.ts`.
- DB client: `apps/server/src/db/index.ts`.
- Migrations: `apps/server/drizzle`.
- Drizzle config: `apps/server/drizzle.config.ts`.
- Encrypted document table: `encrypted_cv_document`.
- Public snapshot table: `public_cv`.

## Contract

- User-owned records must cascade or be scoped by `userId`.
- Private CV content is stored in `encrypted_cv_document` as ciphertext and key-envelope metadata.
- Public CV content is stored in `public_cv` only after an explicit publish operation.
- Legacy profile, position, and project rows are readable through the migration field only while an encrypted envelope does not exist.
- Legacy rows are deleted after encrypted storage and public snapshot publication are complete.
- Migration files must be generated and committed with schema changes.

## Done

- Data access preserves ownership boundaries and encrypted/private/public storage boundaries.
- Local and remote migration commands remain documented in package scripts.

## Verification

- Run `yarn workspace @working-cv/server test:integration`.
- For schema changes, run `yarn workspace @working-cv/server db:generate` and
  inspect the generated migration.
