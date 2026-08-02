# Icon Package Instructions

## Scope

This workspace is `@working-cv/icon`, the shared React icon and wordmark package. Repository-level rules in the root `AGENTS.md` also apply here.

## Icon Contracts

- Build icons through the shared `Icon` wrapper and accept `IconProps` so size, dimensions, labels, and SVG attributes behave consistently.
- Use `currentColor` for themeable icon strokes or fills unless a brand asset requires fixed colors.
- Decorative icons must remain hidden from assistive technology by default. Meaningful standalone icons receive an accessible name at the call site.
- Keep SVG `viewBox` geometry intact, avoid embedded raster data, and do not add presentation wrappers around the SVG.
- Give exported components a `displayName` and export every public icon from `src/index.ts`.
- Keep product controls and interaction behavior outside this package; this package provides visual primitives only.

## Verification

Keep tests focused on package exports, accessibility defaults, and shared sizing or SVG prop behavior. Do not add separate smoke tests for every SVG implementation.

Run commands from the repository root:

- `yarn workspace @working-cv/icon test` for export, sizing, and accessibility behavior.
- `yarn workspace @working-cv/icon typecheck` for the public TypeScript API.
- `yarn lint` after changing icon source.

Use the `icon` commit scope for changes isolated to this package.
