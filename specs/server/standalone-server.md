# Standalone Server

## Target

Run authentication, GraphQL, and D1 independently from the Next.js web app.

## Context

- Server workspace: `apps/server` on local port `8787`.
- Web workspace: `apps/web` on local port `3000`.
- Browser requests remain same-origin at `/api/auth/*` and `/api/graphql`.
- Server components use the validated `SERVER_URL` HTTP boundary.

## Local Development

1. Copy `apps/server/.env.example` to `apps/server/.env` and replace the auth
   secret placeholder.
2. Copy `apps/web/.env.example` to `apps/web/.env` when the server is not
   available at the default `http://127.0.0.1:8787`, then update `SERVER_URL`.
3. `yarn workspace @working-cv/server dev` applies local D1 migrations before starting the Worker. Run `yarn workspace @working-cv/server db:migrate:local` separately when validating migrations without starting the Worker.
4. Run `yarn dev` to start both persistent workspace development tasks.

## Contract

- The server exclusively owns Better Auth configuration, GraphQL schema and
  resolvers, Drizzle schema, D1 migrations, and the D1 binding.
- The web app may consume the server only through HTTP clients and same-origin
  proxy routes.
- Server environment validation rejects placeholder secrets, invalid URLs, and
  incomplete OAuth credential groups before creating runtime services.
- `ACCOUNT_RECOVERY_KEK` is optional. When configured outside D1, it enables
  account-login recovery while a D1-only export still cannot decrypt private CV
  ciphertext. Enabling this feature means the server can decrypt the document
  key during an authenticated recovery request.

## Verification

- `yarn verify` checks formatting, Relay drift, forbidden patterns, boundaries,
  and types.
- `yarn test --skip-nx-cache` runs all unit tests without Lerna task cache reuse.
- `yarn workspace @working-cv/server test:integration` verifies local D1.
- `yarn test:e2e` verifies authenticated browser workflows.
- `yarn workspace @working-cv/server build` verifies the API Worker bundle.
- `yarn workspace @working-cv/web build:cloudflare` verifies the web Worker.
