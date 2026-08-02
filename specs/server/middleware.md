# Middleware

## Target

Protect authenticated routes and initialize locale cookies at the edge-compatible
middleware layer.

## Context

- Middleware: `apps/web/src/middleware.ts`.
- Protected prefixes: `/dashboard` and `/onboarding`.
- Locale cookie constants: `apps/web/src/i18n/routing.ts`.

## Contract

- Requests to protected prefixes without a Better Auth session cookie redirect to
  `/login`.
- API, Next internals, Vercel internals, and static files are excluded.
- Keep the file on `middleware.ts` while Cloudflare OpenNext cannot support
  Node.js `proxy.ts` middleware.

## Done

- Protected pages reject signed-out requests before route rendering.
- Locale cookies are set for page requests that do not already have one.

## Verification

- Run `yarn workspace @working-cv/web test -- src/__tests__/middleware.test.ts`.
- Manually check signed-out redirects and locale cookie creation.
