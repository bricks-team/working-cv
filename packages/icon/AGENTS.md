# Icon guidance

- Use the shared `Icon` wrapper and `IconProps` for size, labels, and SVG props.
- Use `currentColor` for stroke and fill unless the asset has brand colors.
- Preserve the source `viewBox`. Do not add raster data or interactive wrappers.
- Set `displayName` for every public icon. Export each public icon from `src/index.ts`.
