# Web App Router

## Target

Keep the Next.js App Router structure predictable across public, protected, and
API route groups.

## Context

- App root: `apps/web/src/app/layout.tsx`.
- Public routes live under `apps/web/src/app/(public)`.
- Protected routes live under `apps/web/src/app/(protected)`.
- API routes live under `apps/web/src/app/api`.

## Contract

- Public routes must not require an authenticated session.
- Protected routes must rely on server-side session checks before rendering user
  data.
- Route-level error and not-found components should stay close to the route they
  handle.

## Done

- New routes are placed in the matching route group.
- Shared layout behavior is implemented in the nearest common layout.

## Verification

- Run `yarn lint`.
- For route behavior changes, run the matching web tests or perform browser QA.
