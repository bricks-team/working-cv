# Tabler Icon Research

- Reviewed: 2026-07-25

### Source

- Icon catalog: https://tabler.io/icons
- Versioned SVG source: https://github.com/tabler/tabler-icons/tree/v3.45.0/icons/outline

### Evidence

The official Tabler icon catalog provides outline variants with a 24 by 24 viewBox, a two-pixel current-color stroke, round line caps and joins. The audited shared controls use the following matching path geometry:

- `check`: `M5 12l5 5l10 -10`
- `minus`: `M5 12l14 0`
- `x`: `M18 6l-12 12`, `M6 6l12 12`
- `selector`: `M8 9l4 -4l4 4`, `M16 15l-4 4l-4 -4`
- `chevron-left`: `M15 6l-6 6l6 6`
- `chevron-right`: `M9 6l6 6l-6 6`

### Adopt

working.cv adopts these outline geometries for shared Checkbox, Select, Dialog, Date Picker, and Month Picker controls through `@working-cv/icon`. Every audited SVG is rendered through the local `Icon` wrapper.

### Do Not Adopt

working.cv does not adopt Tabler's product branding, runtime package, generated styles, or an external icon wrapper. The local shared `Icon` contract remains authoritative.

### Provenance

The icon source repository is MIT licensed. The local files reproduce the small SVG path data from the official source and keep the versioned source URL here for provenance. Brand logos and the working.cv wordmark are explicit non-Tabler assets and are excluded from the control-icon audit. Side navigation accepts arbitrary React nodes by design; current audited controls do not use that escape hatch for their icons.

### Local Evidence

- `packages/icon/src/__tests__/icons.test.tsx`
- `packages/icon/src/components/check-icon.tsx`
- `packages/icon/src/components/minus-icon.tsx`
- `packages/icon/src/components/close-icon.tsx`
- `packages/icon/src/components/selector-icon.tsx`
- `packages/design-system/src/components/checkbox/checkbox.tsx`
- `packages/design-system/src/components/select/select.tsx`
- `packages/design-system/src/components/dialog/dialog.tsx`
- `packages/design-system/src/components/date-picker/navigation.tsx`
- `packages/design-system/src/components/date-picker/date-picker.test.tsx`
