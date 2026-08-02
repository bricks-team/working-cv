# Web Error States

## Target

Keep route errors, global errors, and not-found states useful and visually
consistent.

## Context

- Root route states:
  [`apps/web/src/routes/__root.tsx`](../../apps/web/src/routes/__root.tsx).
- Public CV states:
  [`apps/web/src/routes/$username.tsx`](../../apps/web/src/routes/$username.tsx).
- Shared content: [`error-content.tsx`](../../apps/web/src/components/error-content.tsx) and
  [`not-found-content.tsx`](../../apps/web/src/components/not-found-content.tsx).

## Contract

- Root route failures render the shared error content with retry and home actions.
- A missing public snapshot renders not-found content; a public API failure renders retryable error
  content.
- Error UI does not expose raw errors, stack traces, or secrets.
- Error descriptions retain alert semantics while the overall visual tone remains calm.

## Done

- Users can recover from expected missing pages and route-level failures.
- Error UI does not expose secrets or raw stack traces.

## Verification

- Run `yarn lint`.
- Manually trigger not-found and route error states when UI changes touch them.
