# TypeScript Config Package

## Target

Centralize shared TypeScript compiler settings for apps and packages.

## Context

- Package: `packages/typescript-config`.
- Base config: `packages/typescript-config/base.json`.
- React library config: `packages/typescript-config/react-library.json`.
- Next.js config: `packages/typescript-config/nextjs.json`.

## Contract

- Workspace packages should extend the closest shared config.
- Strictness changes must be intentional and verified across the monorepo.
- Package-specific overrides belong in the package `tsconfig.json`.

## Done

- Apps and packages typecheck with shared settings.
- Config changes do not silently weaken type safety.

## Verification

- Run `yarn typecheck`.
- Inspect package `tsconfig.json` files when shared config changes.
