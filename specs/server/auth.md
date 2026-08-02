# Authentication

## Target

Centralize social sign-in, session lookup, and username ownership through
Better Auth.

## Context

- Auth setup: `apps/server/src/auth.ts`.
- Worker route: `apps/server/src/index.ts`.
- Same-origin proxy: `apps/web/src/app/api/auth/[...all]/route.ts`.
- Client helper: `apps/web/src/lib/auth-client.ts`.
- Middleware session cookie check: `apps/web/src/middleware.ts`.

## Contract

- Supported providers are Google, Apple, Discord, Twitter, and LinkedIn.
- Apple credentials are optional and must only enable Apple when complete.
- Protected server code must call session helpers instead of trusting client
  state.
- Account linking is allowed only for trusted providers.

## Done

- Signed-in users receive a session usable by protected routes and GraphQL.
- Signed-out users are redirected away from protected pages.

## Verification

- Run server auth tests and `yarn test:e2e`.
