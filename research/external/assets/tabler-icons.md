# Tabler icon geometry

- Reviewed: 2026-08-09

### Sources

- [Tabler icon catalog](https://tabler.io/icons)
- [`v3.46.0` outline SVG](https://github.com/tabler/tabler-icons/tree/v3.46.0/icons/outline)
- [`v3.46.0` filled SVG](https://github.com/tabler/tabler-icons/tree/v3.46.0/icons/filled)
- [`v3.46.0` MIT license](https://github.com/tabler/tabler-icons/blob/v3.46.0/LICENSE)

### Adopt

- Use reviewed `v3.46.0` SVG geometry for shared control icons.
- Use filled school and award geometry for education and certification navigation.
- Render paths through the local `Icon` wrapper. Preserve pinned source URLs for copied path data.

### Do Not Adopt

- Do not import Tabler runtime wrappers, generated styles, branding, or brand logos.
- Do not update geometry automatically from an unpinned catalog.

### Provenance

- Tabler Icons `v3.46.0` uses MIT licensing. Only small SVG path data is reused; this repository owns component structure and wrappers.

### Local Evidence

- `packages/icon/src/icons.test.tsx`
- `packages/icon/src/components/check-icon.tsx`
- `packages/icon/src/components/close-icon.tsx`
- `packages/icon/src/components/chevron-down-icon.tsx`
- `packages/icon/src/components/school-filled-icon.tsx`
- `packages/icon/src/components/award-filled-icon.tsx`
