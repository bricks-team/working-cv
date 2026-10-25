# Snackbar motion

- Reviewed: 2026-08-08

### Sources

- [Base UI Toast](https://base-ui.com/react/components/toast)

### Adopt

- Let the primitive measure toast height and stack position through CSS variables.
- Animate stack movement, entry, and exit with transform and opacity only.
- Preserve focus and hover pause, F6 navigation, and swipe dismissal.

### Do Not Adopt

- Do not shrink overlapping notifications in ways that hide information.
- Do not copy external colors, spacing, shadows, or class names.

### Provenance

- Base UI 1.6 documentation establishes behavior and CSS variables. Local tokens define independent styling.

### Local Evidence

- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
- `apps/web/e2e/critical-workflows.spec.ts`
