# Icon guidance

This package owns shared React SVG icons and wordmarks.

- Use the shared `Icon` wrapper and `IconProps` for size, labels, and SVG props.
- Use `currentColor` for stroke and fill unless the asset has brand colors.
- Hide decorative icons from assistive technology by default. Callers give meaningful standalone icons an accessible name.
- Preserve the source `viewBox`. Do not add raster data or interactive wrappers.
- Set `displayName` for every public icon and export it from `src/index.ts`.
