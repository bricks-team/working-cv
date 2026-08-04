# Web Router

## Runtime

The web workspace is a client-rendered Vite application. TanStack Router generates
`apps/web/src/routeTree.gen.ts` from the file routes under
[`apps/web/src/routes`](../../apps/web/src/routes), and
[`apps/web/src/worker.ts`](../../apps/web/src/worker.ts) serves the built assets with an
`index.html` fallback for extensionless paths.

## Routes

- `/`, `/login`, `/legals/privacy`, and `/legals/terms` are public.
- `/$username` loads the published snapshot for a username. An active username redirect replaces
  the URL with its canonical username.
- `/dashboard` requires a Better Auth session and a username. Signed-out visitors go to `/login`;
  signed-in users without a username go to `/onboarding/getting-started`.
- `/onboarding` requires a session. `/onboarding/` redirects to
  `/onboarding/getting-started`, which sends users with an existing username to `/dashboard`.
- Root error and not-found UI lives in
  [`apps/web/src/routes/__root.tsx`](../../apps/web/src/routes/__root.tsx). Public CV loading errors
  and missing snapshots use the route-specific states in
  [`apps/web/src/routes/$username.tsx`](../../apps/web/src/routes/$username.tsx).

## Theme bootstrap

This workspace is CSR-only. Theme preference is applied with a blocking head script injected by
Vite from [`apps/web/src/lib/theme.ts`](../../apps/web/src/lib/theme.ts) so `data-theme` exists
before first paint. [`ThemeProvider`](../../apps/web/src/providers/theme-provider.tsx) owns runtime
OS preference updates. If the app later adopts TanStack Start SSR, reuse the same script body via
`ScriptOnce`.

Route guards obtain session state from the standalone API through
[`getSession`](../../apps/web/src/lib/browser-api/client.ts). They do not infer authentication from
browser-only state.

## Authentication URLs

Browser API calls use the standalone API origin and include credentials. Production resolves that
origin to `https://api.working.cv`; development defaults to `http://localhost:8787`.

OAuth has two destinations:

- Providers return to the Better Auth handler on the API origin. The production Google provider
  callback is `https://api.working.cv/api/auth/callback/google`; other providers use the same path
  with their provider identifier.
- Every social sign-in sends an absolute application callback derived from the current web origin.
  The production value is `https://www.working.cv/dashboard`.

The callback construction is enforced by
[`auth-forms.test.tsx`](../../apps/web/src/components/__tests__/auth-forms.test.tsx).

## Verification

- `yarn workspace @working-cv/web test`
- `yarn workspace @working-cv/web typecheck`
- `yarn workspace @working-cv/web build:cloudflare`
- `yarn test:e2e`
