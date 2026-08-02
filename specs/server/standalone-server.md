# Standalone Server

## Target

Run authentication, GraphQL, account recovery, and D1 in a standalone API Worker.

## Context

- Server workspace: `apps/server` on local port `8787`.
- Web workspace: `apps/web` on local port `3000`.
- Browser requests go directly to the configured API origin and include credentials.
- The server applies credentialed CORS only for origins listed in `WEB_ORIGINS`.

## Local Development

1. Create `apps/server/.env` from `apps/server/.env.example`, replace the auth secret placeholder,
   and set `BETTER_AUTH_URL=http://127.0.0.1:8787`. The checked-in server `dev` script binds
   Wrangler to port `8787`; the example's web-origin value is not a usable standalone API base URL.
2. Set `WEB_ORIGINS` to the exact browser origin used for the Vite app. The Vite development port
   is `3000` by default.
3. Set `VITE_SERVER_URL` for the web build when the server is not available at the default
   `http://127.0.0.1:8787`.
4. `yarn workspace @working-cv/server dev` applies local D1 migrations before starting the Worker.
   Run `yarn workspace @working-cv/server db:migrate:local` separately when validating migrations
   without starting the Worker.
5. Run `yarn dev` to start both persistent workspace development tasks after the environment values
   match these origins.

## Contract

- The server exclusively owns Better Auth configuration, GraphQL schema and
  resolvers, Drizzle schema, D1 migrations, and the D1 binding.
- The web app consumes the server only through its credentialed HTTP clients.
- Server environment validation rejects placeholder secrets, invalid URLs, and
  incomplete OAuth credential groups before creating runtime services.
- `ACCOUNT_RECOVERY_KEK` is optional and remains outside D1. When configured, the API wraps
  document keys during setup and unwraps them during authenticated recovery. The API therefore has
  access to the document key during both operations.

## Verification

- `yarn verify` checks formatting, Relay drift, forbidden patterns, boundaries,
  and types.
- `yarn test` runs repository unit tests.
- `yarn workspace @working-cv/server test:integration` verifies local D1.
- `yarn test:e2e` verifies authenticated browser workflows.
- `yarn workspace @working-cv/server build` verifies the API Worker bundle.
- `yarn workspace @working-cv/web build:cloudflare` verifies the web Worker.
