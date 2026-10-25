# Floating surface motion

- Reviewed: 2026-08-09

### Sources

- [Base UI animation handbook](https://base-ui.com/react/handbook/animation)
- [Jakub Krehel skills](https://github.com/jakubkrehel/skills)
- [Emil Kowalski skills](https://github.com/emilkowalski/skills)

### Adopt

- Menus, selects, comboboxes, popovers, and tooltips share transform and opacity transitions.
- Anchored surfaces use Base UI's `--transform-origin` to remain spatially connected to their trigger.
- Limit starting and ending scale to 0.98. Unmount only after exit scale and opacity finish.
- Preserve short button press feedback, transformed snackbar stacks, and reduced-motion behavior.

### Do Not Adopt

- Do not add stagger, blur, or springs to routine navigation, list hover, or inputs.
- Product tokens take precedence over example duration, easing, radius, and shadow.
- Do not preemptively apply will-change everywhere.

### Provenance

- Public interaction principles inform the design without copied code, text, or assets.
- Base UI defines public CSS variables. The repository owns product classes and tokens.

### Local Evidence

- `packages/design-system/src/recipes/floating-surface.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
- `packages/design-system/src/components/combobox/combobox.tsx`
- `packages/design-system/src/components/menu/menu.tsx`
- `packages/design-system/src/components/popover/popover.tsx`
- `packages/design-system/src/components/select/select.tsx`
- `packages/design-system/src/components/tooltip/tooltip.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
