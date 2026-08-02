# Icon Package

## Target

Provide reusable brand and interface icons for the monorepo.

## Context

- Package: `packages/icon`.
- Icon components: `packages/icon/src/components`.
- Exports: `packages/icon/src/index.ts`.
- Tests: `packages/icon/src/__tests__/icons.test.tsx`.

## Contract

- Icons are React components that use the shared `Icon` wrapper and typed `IconProps`.
- Decorative icons are hidden from assistive technology by default; meaningful standalone icons
  receive their accessible name at the call site.
- App code imports icons from `@working-cv/icon`.
- Public icons are exported through the package entry point.

## Done

- Icons render consistently in UI package components and web app pages.
- Brand icons remain isolated from generic UI behavior.

## Verification

- Run `yarn workspace @working-cv/icon test`.
- Run `yarn workspace @working-cv/icon typecheck`.
- Check rendered size and accessibility label usage where icons are interactive.
