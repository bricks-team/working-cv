# TypeScript Config Package Instructions

## Scope

This workspace is `@working-cv/typescript-config`, the shared TypeScript configuration package. Repository-level rules in the root `AGENTS.md` also apply here.

## Configuration Contracts

- Keep `base.json` suitable for every workspace. Put framework-specific settings in `nextjs.json` and React library settings in `react-library.json`.
- Preserve strict type checking, bundler module resolution, isolated modules, and no-emit behavior unless a repository-wide migration explicitly changes them.
- Do not add application paths, aliases, generated-file locations, or package-specific globals to shared presets.
- Keep presets composable through relative `extends` entries and publish every intended preset through the package `files` contract.
- Treat a shared config change as repository-wide even when the diff is one JSON file.

## Verification

Run `yarn typecheck` and `yarn test` from the repository root after every change so all consumers are checked. Run `yarn lint` to validate JSON formatting.

Use the `typescript-config` commit scope for changes isolated to this package.
