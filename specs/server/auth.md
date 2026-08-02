# Authentication

## Target

Centralize social sign-in, session lookup, and username ownership through
Better Auth.

## Evidence

- Auth setup: [`apps/server/src/auth.ts`](../../apps/server/src/auth.ts).
- Worker route: [`apps/server/src/index.ts`](../../apps/server/src/index.ts).
- Client helper: [`apps/web/src/lib/auth-client.ts`](../../apps/web/src/lib/auth-client.ts).
- Route guards: [`apps/web/src/routes`](../../apps/web/src/routes).

## Contract

- Supported providers are Google, Discord, Twitter, and LinkedIn. A provider is enabled only
  when its complete credential group is present.
- Google requests only the `openid`, `email`, and `profile` scopes.
- Better Auth is served under `/api/auth/*` by the standalone API Worker. `BETTER_AUTH_URL` is the
  API's public origin. Local standalone development therefore uses
  `BETTER_AUTH_URL=http://localhost:8787`, matching the server `dev` port and the browser client's
  default API origin. The production Google provider callback is
  `https://api.working.cv/api/auth/callback/google`.
- Social sign-in supplies an absolute post-authentication callback derived from the web origin. The
  production application callback is `https://www.working.cv/dashboard`.
- The API Worker redirects `/dashboard` to the primary configured web origin so authentication
  fallbacks cannot strand the browser on the API host.
- Browser auth requests include credentials and are accepted only from configured `WEB_ORIGINS`.
- Protected routes and GraphQL resolvers obtain the session from Better Auth rather than trusting
  client assertions.
- Account linking is enabled for the four configured providers.

## Done

- Signed-in users receive a session usable by protected routes and GraphQL.
- Signed-out users are redirected away from protected pages.

## Verification

- `yarn workspace @working-cv/server test`
- `yarn workspace @working-cv/web test`
- `yarn test:e2e`
