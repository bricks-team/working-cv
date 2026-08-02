# Web Error States

## Target

Keep route errors, global errors, and not-found states useful and visually
consistent.

## Context

- Global error: `apps/web/src/app/global-error.tsx`.
- App error: `apps/web/src/app/error.tsx`.
- App not found: `apps/web/src/app/not-found.tsx`.
- Shared content: `apps/web/src/components/error-content.tsx` and
  `apps/web/src/components/not-found-content.tsx`.

## Contract

- Route-specific errors should use the nearest error boundary.
- Global errors should avoid assuming app providers are available.
- Not-found states should offer a safe navigation path.

## Done

- Users can recover from expected missing pages and route-level failures.
- Error UI does not expose secrets or raw stack traces.

## Verification

- Run `yarn lint`.
- Manually trigger not-found and route error states when UI changes touch them.
