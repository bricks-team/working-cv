# TypeScript Config Package

## Target

Centralize shared TypeScript compiler settings for apps and packages.

## Context

- Package: `packages/typescript-config`.
- Base config: `packages/typescript-config/base.json`.
- React library config: `packages/typescript-config/react-library.json`.

## Contract

- Workspace packages extend the closest shared config.
- The base preset enables strict checking, unchecked-index protection, bundler module resolution,
  isolated modules, and no emit.
- The React library preset extends the base and enables declaration maps and source maps.
- Strictness changes are verified across the monorepo.
- Package-specific overrides belong in the package `tsconfig.json`.

## Done

- Apps and packages typecheck with shared settings.
- Config changes do not silently weaken type safety.

## Verification

- Run `yarn typecheck`.
- Inspect package `tsconfig.json` files when shared config changes.
