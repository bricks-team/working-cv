# Cloudflare Deployment

## Target

Deploy the standalone API Worker and the OpenNext web Worker as separate
Cloudflare services.

## Context

- API Worker config: `apps/server/wrangler.jsonc`.
- Web Worker config: `apps/web/wrangler.jsonc`.
- Web OpenNext config: `apps/web/open-next.config.ts`.
- Server owns the D1 binding and migrations; web owns no database binding.

## Contract

- Apply D1 migrations before deploying server code that depends on them.
- Deploy the server before the web app when their HTTP contract changes.
- Configure web `SERVER_URL` to the deployed server origin.
- Configure server `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `WEB_ORIGINS`, and
  complete OAuth credential groups through Cloudflare secrets and variables.
- Optionally configure `ACCOUNT_RECOVERY_KEK` as a Cloudflare secret containing a
  base64-encoded 256-bit key. This secret must not be stored in D1 or source
  control; it enables login-based recovery of the browser-held document key.
  Generate one with `openssl rand -base64 32` and set it with
  `wrangler secret put ACCOUNT_RECOVERY_KEK`.
- Pull request CI performs dry-run builds only and never receives deployment
  credentials.

## Done

- `@working-cv/server` produces a standalone Worker entry.
- `@working-cv/web` produces an OpenNext Worker and static assets.

## Verification

- Run `yarn workspace @working-cv/server build`.
- Run `yarn workspace @working-cv/web build:cloudflare`.
- Run `yarn workspace @working-cv/server db:migrate:local` before local schema
  testing; reserve `db:migrate:remote` for an explicit deployment operation.
