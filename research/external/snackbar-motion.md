# Snackbar motion

- Reviewed: 2026-08-08

## Sources

- [Base UI Toast](https://base-ui.com/react/components/toast)

## Adopt

Stack motion must not obscure notification text or disrupt keyboard access.

## Do Not Adopt

Shrinking stacked messages can obscure text. External styles and class names are outside the review.

## Provenance

- Base UI 1.6 documentation establishes behavior and CSS variables. Local tokens define independent styling.

## Local Evidence

- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
