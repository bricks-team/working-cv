# Design System Package

## Target

Provide reusable accessible UI components for the web app and Storybook.

## Context

- Package: `packages/design-system`.
- Components: [`packages/design-system/src/components`](../../packages/design-system/src/components).
- Primitives: [`packages/design-system/src/primitives`](../../packages/design-system/src/primitives).
- Tokens: [`packages/design-system/tokens.css`](../../packages/design-system/tokens.css) and
  [`packages/design-system/tokens`](../../packages/design-system/tokens).
- Design reference: the repository-level `DESIGN.md`.
- Storybook stories live in `docs/storybook/stories`.
- Component tests live beside components as `*.test.tsx`.

## Contract

- Web app UI uses `@working-cv/design-system` before adding local equivalents.
- Components compose accessible Base UI primitives where one exists instead of rebuilding focus, keyboard, or native semantics.
- Application code consumes semantic roles; primitive palette values remain inside the token package.
- Button, IconButton, TextField, and Select trigger expose the shared `ControlSize` scale: `xsmall` 28px, `small` 32px, `medium` 36px, `large` 40px, `xlarge` 44px, and `xxlarge` 48px.
- Buttons use 12px labels at `xsmall` and 14px at larger sizes. Select triggers use 12px at
  `xsmall` and `small`, then 14px. Text fields use 16px input text below the `sm` breakpoint and
  14px from that breakpoint upward.
- Button horizontal padding matches the shared input scale: `xsmall` 8px, `small` 10px,
  `medium` 12px, `large` 14px, `xlarge` 16px, `xxlarge` 20px. Icon-only actions stay square.
- Side navigation items use the 36px (`h-9`) control row. Collapsed content/footer inset uses
  `px-dimension-2-5` so rows become 36×36 in the 56px rail; prefix icons stay at a fixed `left-2`
  inset so the 20px icon stays centered without a left/right recenter animation; labels fade on
  collapse.
- Menu and select popup items use the `medium` 36px control height and 12px horizontal padding so popup actions align with the shared control scale.
- Named font weights are limited to 400, 500, and 600; bold resolves to 600.
- Interactive variants define hover, pressed, focus-visible, and disabled behavior. Selected controls additionally define selected and selected-pressed behavior.
- Icon-only actions require an accessible name.
- Components preserve keyboard and focus behavior.
- Visual changes update stories when they affect expected states.

## Done

- Shared components are exported from `packages/design-system/src/index.ts`.
- Component tests and stories cover the relevant variants.
- The same size name has the same height across supported single-line controls.
- Light and dark semantic tokens preserve state distinction without application-local raw colors.
- Dark canvas (`background-layer`, side navigation), elevated panels, neutral insets, and strokes stay on
  distinct neutral steps so section borders and skeleton bones remain visible.
- Tests protect interaction, accessibility, complex state, or public contracts at the lowest useful
  layer. Storybook covers visual states that benefit from catalog review.

## Verification

- Run `yarn workspace @working-cv/design-system test`.
- Run `yarn workspace @working-cv/design-system typecheck`.
- Run `yarn quality:no-excuse` to enforce repository-wide package and typography boundaries.
- Run Storybook when visual behavior changes.
