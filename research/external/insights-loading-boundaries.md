# Insights loading boundaries

- Reviewed: 2026-09-22

## Sources

- [tanstack.com data loading](https://tanstack.com/router/latest/docs/guide/data-loading)
- [React useDeferredValue](https://react.dev/reference/react/useDeferredValue)
- [React Suspense](https://react.dev/reference/react/Suspense)

## Adopt

A slow chart should not block navigation or invalidate an authenticated session.

## Do Not Adopt

Delaying statistics alone cannot verify session loading. Matching outlines do not establish skeleton alignment.

## Provenance

- Official APIs inform loading and state-preservation contracts. No external source code or visual assets are copied.

## Local Evidence

- `apps/web/src/routes/_workspace.insights.lazy.tsx`
