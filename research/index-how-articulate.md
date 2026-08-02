# Index How: Articulate

## Review record

- Reviewed: 2026-07-26
- Scope: typography, responsive layout, interaction targets, motion, accessibility, and component contracts

### Source

- [Articulate](https://index.how/to/articulate)

### Useful principles

Articulate presents a shared vocabulary for precise interface decisions. The principles most relevant to working.cv were tabular numerals for changing values, mobile-aware viewport units, safe-area protection for fixed or bounded surfaces, and a minimum 44px touch target for interactive controls. It also reinforces explicit focus, semantic controls, separate component states, and skeletons that preserve layout.

### Adopt

- Use tabular numerals in the application’s base typography so dates, years, counts, and other changing values do not shift as their glyph widths change.
- Use `dvh` for bounded dialog surfaces so mobile browser chrome does not create avoidable overflow.
- Include the bottom safe-area inset in dialog padding.
- Give default icon-only actions and the side-navigation trigger a 44px interaction area while preserving compact opt-in control sizes for dense controls.

### Do Not Adopt

- Do not apply a global 16px size to every label or caption; the existing semantic scale intentionally retains compact metadata and navigation text.
- Do not copy Index How’s visual language, token names, component implementations, or branding.
- Do not add a component or animation without a local product contract and regression value.

### Local Evidence

- Base typography: `apps/web/src/app/globals.css`
- Icon-only button contract: `packages/design-system/src/recipes/button.ts` and `packages/design-system/src/components/button/button.test.tsx`
- Dialog viewport and safe-area contract: `packages/design-system/src/components/dialog/dialog.tsx` and `packages/design-system/src/components/dialog/dialog.test.tsx`
- Side-navigation touch target: `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- Full regression coverage: `yarn test` and `yarn typecheck`

### Provenance

Index How is used as design education and behavioral evidence only. No source code, token names, visual assets, or branding are copied into working.cv.
