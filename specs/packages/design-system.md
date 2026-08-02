# Design System Package

## Target

Provide reusable accessible UI components for the web app and Storybook.

## Context

- Package: `packages/design-system`.
- Components: `packages/design-system/src/components`.
- Primitives: `packages/design-system/src/primitives`.
- Tokens: `packages/design-system/tokens.css` and `packages/design-system/tokens`.
- Design reference: the repository-level `DESIGN.md`.
- Storybook stories live in `docs/storybook/stories`.
- Component tests live beside components as `*.test.tsx`.

## Contract

- Web app UI should use `@working-cv/design-system` before adding local equivalents.
- Components compose accessible Base UI primitives where one exists instead of rebuilding focus, keyboard, or native semantics.
- Application code consumes semantic roles; primitive palette values remain inside the token package.
- Button, IconButton, TextField, and Select trigger expose the shared `ControlSize` scale: `xsmall` 28px, `small` 32px, `medium` 36px, `large` 40px, `xlarge` 44px, and `xxlarge` 48px.
- Inputs and Select controls use 12px text at `xsmall` and `small`; buttons use 14px action labels across the compact scale, and all controls use 14px from `medium` upward. 16px body text is reserved for long-form content.
- Menu and select popup items use the `medium` 36px control height and 12px horizontal padding so popup actions align with the shared control scale.
- Named font weights are limited to 400, 500, and 600; bold resolves to 600.
- Interactive variants define hover, pressed, focus-visible, and disabled behavior. Selected controls additionally define selected and selected-pressed behavior.
- Icon-only actions require an accessible name.
- Components must preserve keyboard and focus behavior.
- Visual changes should update stories when they affect expected states.

## Done

- Shared components are exported from `packages/design-system/src/index.ts`.
- Component tests and stories cover the relevant variants.
- The same size name has the same height across supported single-line controls.
- Light and dark semantic tokens preserve state distinction without application-local raw colors.
- New exported components include at least one test file and one Storybook story
  unless they are pure re-export modules.

## Verification

- Run `yarn workspace @working-cv/design-system test`.
- Run `yarn quality:no-excuse` to enforce repository-wide package and typography boundaries.
- Run Storybook when visual behavior changes.
