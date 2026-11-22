# TypeScript preset guidance

This package owns shared TypeScript configuration.

- Keep `base.json` usable by every workspace. Put React settings in `react-library.json`.
- Preserve strict checking, bundler module resolution, isolated modules, and no-emit behavior.
- Keep application aliases, generated paths, and package-specific globals outside shared presets.
- Use relative paths in `extends`. List the presets that you distribute in the package manifest's `files` field.
