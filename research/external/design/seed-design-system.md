# SEED design principles

- Reviewed: 2026-08-17

### Sources

- [SEED Design `ee090a3`](https://github.com/daangn/seed-design/tree/ee090a39c3df7fe5ae37f695871a66d5e4085151)
- [seed-design.io badge](https://seed-design.io/docs/components/badge)
- [SEED Side Navigation source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/SideNavigation/SideNavigation.tsx)
- [SEED Callout source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Callout/Callout.tsx)
- [SEED Snackbar source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Snackbar/Snackbar.tsx)
- [SEED Date Picker headless source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react-headless/date-picker/src/useDatePicker.ts)
- [SEED Date Picker types](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react-headless/date-picker/src/types.ts)
- [SEED Date Picker documentation](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/docs/content/react/components/date-picker.mdx)
- [seed-design.io help bubble](https://seed-design.io/docs/components/help-bubble)
- [seed-design.io help bubble](https://seed-design.io/react/components/help-bubble)
- [seed-design.io loading](https://seed-design.io/docs/guidelines/loading)
- [SEED Skeleton source](https://github.com/daangn/seed-design/blob/ee090a39c3df7fe5ae37f695871a66d5e4085151/packages/qvism-preset/src/recipes/skeleton.ts)
- [SEED animation keyframes](https://github.com/daangn/seed-design/blob/ee090a39c3df7fe5ae37f695871a66d5e4085151/packages/qvism-preset/src/keyframes.ts)

### Adopt

- Compose reusable components from semantic slots and explicit interaction states.
- Preserve navigation current, disabled, collapsed, focus, and responsive states.
- Structure persistent feedback with title, description, link, icon, and dismissal.
- Use snackbars for completion and nearby feedback for errors, with pause and dismissal behavior.
- Keep badges noninteractive. Separate size, semantic tone, and emphasis.
- Keep selected dates separate from visible calendar ranges. Initial views prefer selection, explicit default, then today.
- Short help opens beside field labels on hover, focus, or tap and closes on outside interaction.
- Skeletons show structure and shimmer. Overlap fade-out and fade-in when content becomes ready.
- Use separate entrance and exit easing. Reduced motion reveals ready content immediately.

### Do Not Adopt

- Do not copy SEED source, recipes, token names, icons, branding, package APIs, or runtime dependencies.
- Do not add abstractions without a local control or workflow need.
- Local design, accessibility tests, and source take precedence over external examples.
- Do not replace the local picker with complete external wheel or calendar runtimes.

### Provenance

- Reviewed SEED revisions use Apache-2.0. Use the observed behavior as a reference for an independent implementation. This repository owns its APIs, tokens, icons, and assets.

### Local Evidence

- `DESIGN.md`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `packages/design-system/src/components/callout/callout.tsx`
- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/badge/badge.tsx`
- `packages/design-system/src/components/date-picker/date-picker.tsx`
- `packages/design-system/src/components/date-picker/range-picker.tsx`
- `packages/design-system/src/components/help-bubble/help-bubble.tsx`
- `apps/web/src/routes/dashboard/-components/month-range-fields.tsx`
- `apps/web/src/routes/dashboard/-components/markdown-field-header.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-root.module.css`
- `apps/web/src/routes/dashboard/-components/dashboard-editor.module.css`
