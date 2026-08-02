# Icon Package

## Target

Provide reusable brand and interface icons for the monorepo.

## Context

- Package: `packages/icon`.
- Icon components: `packages/icon/src/components`.
- Exports: `packages/icon/src/index.ts`.
- Tests: `packages/icon/src/__tests__/icons.test.tsx`.

## Contract

- Icons should be React components with typed props.
- App code should import icons from `@working-cv/icon`.
- New icons must be exported through the package entry point.

## Done

- Icons render consistently in UI package components and web app pages.
- Brand icons remain isolated from generic UI behavior.

## Verification

- Run `yarn workspace @working-cv/icon test`.
- Check rendered size and accessibility label usage where icons are interactive.
