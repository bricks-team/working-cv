# Insights loading boundaries

- Reviewed: 2026-09-22

### Sources

- [tanstack.com data loading](https://tanstack.com/router/latest/docs/guide/data-loading)
- [React useDeferredValue](https://react.dev/reference/react/useDeferredValue)
- [React Suspense](https://react.dev/reference/react/Suspense)

### Adopt

- The shared workspace loader owns authentication. The insights page owns range-specific Relay queries.
- Search changes and sibling workspace navigation preserve the session. Leaving and reentering the workspace verifies authentication again.
- Keep the Suspense boundary inside the panel so users can continue to navigate. When the range changes, show a loading indicator and keep the previous statistics visible.
- Share chart frames, spacing, and category-row heights with loaded content. Compare internal geometry in browser tests.

### Do Not Adopt

- Matching panel outlines do not establish internal skeleton alignment.
- Delaying statistics alone does not verify session loading. Test delayed authentication and navigation state separately.

### Provenance

- Official APIs inform loading and state-preservation contracts. No external source code or visual assets are copied.

### Local Evidence

- `apps/web/src/routes/_workspace.insights.lazy.tsx`
- `apps/web/e2e/insights.spec.ts`
