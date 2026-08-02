# Cloudflare Deployment

## Target

Deploy the standalone API Worker and the Vite asset Worker as separate Cloudflare services.

## Context

- API Worker config: [`apps/server/wrangler.jsonc`](../../apps/server/wrangler.jsonc).
- Web Worker config: [`apps/web/wrangler.jsonc`](../../apps/web/wrangler.jsonc).
- Web asset fallback: [`apps/web/src/worker.ts`](../../apps/web/src/worker.ts).
- Server owns the D1 binding and migrations; web owns no database binding.

## Contract

- Apply D1 migrations before deploying server code that depends on them.
- Deploy the server before the web app when their HTTP contract changes.
- Build the web client with `VITE_SERVER_URL` set to the deployed server origin when it differs
  from the production default `https://api.working.cv`.
- Configure server `BETTER_AUTH_URL` to the API origin and configure `BETTER_AUTH_SECRET`,
  `WEB_ORIGINS`, and
  complete OAuth credential groups through Cloudflare secrets and variables.
- Optionally configure `ACCOUNT_RECOVERY_KEK` as a Cloudflare secret containing a
  base64-encoded 256-bit key. This secret must not be stored in D1 or source
  control. The API uses it to wrap the browser-generated document key and unwrap that key for an
  authenticated recovery request. Possession of the KEK and the D1 data is sufficient to recover
  document keys.
  Generate one with `openssl rand -base64 32` and set it with
  `wrangler secret put ACCOUNT_RECOVERY_KEK`.
- Pull request CI never receives deployment credentials or applies remote D1 migrations.

## Done

- `@working-cv/server` produces a standalone Worker entry.
- `@working-cv/web` produces Vite static assets and a Worker that falls back to `index.html` for
  client routes.

## Verification

- Run `yarn workspace @working-cv/server build`.
- Run `yarn workspace @working-cv/web build:cloudflare`.
- Run `yarn workspace @working-cv/server db:migrate:local` before local schema
  testing; reserve `db:migrate:remote` for an explicit deployment operation.
