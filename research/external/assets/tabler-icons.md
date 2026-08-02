# Tabler Control Icons

- Reviewed: 2026-08-02

### Sources

- [Official Tabler icon catalog](https://tabler.io/icons)
- [Versioned outline SVG source at `v3.45.0`](https://github.com/tabler/tabler-icons/tree/v3.45.0/icons/outline)
- [MIT license at `v3.45.0`](https://github.com/tabler/tabler-icons/blob/v3.45.0/LICENSE)

The immutable official source still confirms the audited 24 by 24 view box, two-pixel current-color stroke, rounded caps and joins, and path geometry used by the local check, minus, close, selector, and chevron control icons.

### Adopt

- Retain the audited small SVG path geometry from Tabler `v3.45.0` for shared control icons.
- Render every adopted path through the repository-owned `Icon` wrapper so size, accessibility, and composition remain consistent.
- Keep the immutable versioned source as the provenance boundary for the copied path data.

### Do Not Adopt

- Do not add the Tabler runtime package, generated styles, external wrapper, branding, or brand-logo assets.
- Do not replace the working.cv wordmark or repository-owned icon contract.
- Do not silently update copied geometry from an unpinned catalog revision.

### Provenance

Tabler Icons `v3.45.0` is MIT licensed. The local icon components reproduce only the small audited SVG path data and retain the license and version source here; component structure and the shared wrapper remain repository-owned.

### Local Evidence

- `packages/icon/src/__tests__/icons.test.tsx`
- `packages/icon/src/components/check-icon.tsx`
- `packages/icon/src/components/minus-icon.tsx`
- `packages/icon/src/components/close-icon.tsx`
- `packages/icon/src/components/selector-icon.tsx`
- `packages/icon/src/components/chevron-left-icon.tsx`
- `packages/icon/src/components/chevron-right-icon.tsx`
