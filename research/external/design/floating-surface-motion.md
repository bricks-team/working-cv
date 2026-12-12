# Floating surface motion

- Reviewed: 2026-08-09

## Sources

- [Base UI animation handbook](https://base-ui.com/react/handbook/animation)
- [Jakub Krehel skills](https://github.com/jakubkrehel/skills)
- [Emil Kowalski skills](https://github.com/emilkowalski/skills)

## Adopt

Anchoring motion to the trigger keeps the perceived origin stable when positioning flips.

## Do Not Adopt

Routine navigation does not justify stagger, blur, springs or permanent layer promotion.

## Provenance

- Public interaction principles inform the design without copied code, text, or assets.
- Base UI defines public CSS variables. The repository owns product classes and tokens.

## Local Evidence

- `packages/design-system/src/recipes/floating-surface.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
- `packages/design-system/src/components/combobox/combobox.tsx`
- `packages/design-system/src/components/menu/menu.tsx`
- `packages/design-system/src/components/popover/popover.tsx`
- `packages/design-system/src/components/select/select.tsx`
- `packages/design-system/src/components/tooltip/tooltip.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
