# SEED Design System

- Reviewed: 2026-08-08

### Sources

- [SEED Design repository at reviewed revision `b1c26fe`](https://github.com/daangn/seed-design/tree/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8)
- [SEED Badge documentation](https://seed-design.io/docs/components/badge)
- [SEED Badge source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Badge/Badge.tsx)
- [SEED Badge recipe](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/qvism-preset/src/recipes/badge.ts)
- [SEED Side Navigation source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/SideNavigation/SideNavigation.tsx)
- [SEED Callout source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Callout/Callout.tsx)
- [SEED Snackbar source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Snackbar/Snackbar.tsx)

The reviewed official revision exposes compound component anatomy, explicit state propagation, responsive side-navigation behavior, structured callout content, a snackbar region with actions and overlap avoidance, and a presentational Badge with size, tone, and emphasis axes.

### Adopt

- Model reusable components with semantic slots and explicit interaction states rather than isolated visual values.
- Preserve current, disabled, collapsed, focus, and responsive state in side navigation while product composition remains application-owned.
- Separate persistent feedback into title, description, link, icon, and dismissal anatomy where the local component contract needs those roles.
- Use transient snackbar feedback for completed actions, keep blocking errors colocated with their workflow, and preserve pause and dismissal behavior.
- Keep accessible primitives and semantic working.cv tokens as the implementation boundary.
- Keep Badge non-interactive, separate its label slot from its container, truncate long labels, and model appearance as size, semantic tone, and weak/solid/outline emphasis.
- Prefer weak badges in repeated metadata such as resume skills and project tags; reserve stronger emphasis for status communication.

### Do Not Adopt

- Do not copy SEED source code, CSS recipes, token names, icons, branding, package APIs, or runtime dependencies.
- Do not force SEED geometry or component coverage onto working.cv when the local control scale or product workflow differs.
- Do not add generic responsive, overlap, or illustration abstractions without a demonstrated local use case.
- Do not treat an upstream implementation as authoritative over `DESIGN.md`, specs, or local accessibility tests.
- Do not copy SEED's generated class names, geometry tokens, tone token names, or framework recipe API.

### Provenance

SEED Design is distributed under Apache-2.0 at the reviewed revision. working.cv uses the official source as behavioral evidence only; local implementations retain repository-owned APIs, primitives, semantic tokens, icons, and assets.

### Local Evidence

- `DESIGN.md`
- `specs/packages/design-system.md`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `packages/design-system/src/components/callout/callout.tsx`
- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/badge/badge.tsx`
- `packages/design-system/src/components/side-navigation/side-navigation.test.tsx`
- `packages/design-system/src/components/callout/callout.test.tsx`
- `packages/design-system/src/components/snackbar/snackbar.test.tsx`
- `packages/design-system/src/components/badge/badge.test.tsx`
