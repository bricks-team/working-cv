# cocso-ui control geometry

- Reviewed: 2026-08-04

### Sources

- [cocso-ui repository](https://github.com/cocso/cocso-ui)
- [Generated button size tokens](https://github.com/cocso/cocso-ui/blob/main/ecosystem/codegen/generated/button.css)

### Adopt

- Align single-line button horizontal padding with the shared input control scale and cocso-ui
  padding-inline values: xsmall 8px, small 10px, medium 12px, large 14px, xlarge 16px.
- Keep icon-only action buttons square (`aspect-square`, zero inline padding).
- For side navigation collapse, tighten content/footer inset to `px-dimension-2-5` so items are
  36×36 in the 56px rail, and keep prefix icons at a fixed `left-2` inset so the 20px glyph stays
  centered; fade labels while the nav width animates. Center the collapse trigger with
  `right-1/2` + `translate-x-1/2` when collapsed.

### Do Not Adopt

- Do not copy cocso-ui source, CSS variable names, package APIs, branding, or codegen output.
- Do not adopt cocso-ui content-padding wrappers when local Button already centers label/prefix
  slots through shared gap tokens.

### Provenance

cocso-ui is treated as behavioral evidence only. Local implementations keep repository-owned
recipes, semantic tokens, and component APIs.

### Local Evidence

- `packages/design-system/src/recipes/button.ts`
- `packages/design-system/src/recipes/control-size.ts`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `specs/packages/design-system.md`
