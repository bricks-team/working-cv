# SEED dashboard publication review

## Review record

- Reviewed: 2026-08-01
- Scope: dashboard navigation, loading placeholders, and the public-CV visibility control

### Sources

- [SEED SideNavigation](https://github.com/daangn/seed-design/tree/dev/packages/react/src/components/SideNavigation)
- [SEED Skeleton](https://github.com/daangn/seed-design/tree/dev/packages/react/src/components/Skeleton)
- [SEED Switch](https://github.com/daangn/seed-design/tree/dev/packages/react/src/components/Switch)

## Evidence

- Side navigation uses a 240px expanded / 56px collapsed layout, 44px menu rows, a 64px header region, and preserves current, disabled, and focus states through the collapsed transition.
- Skeleton supports caller-owned dimensions, 0/8/16/pill radii, and a continuous horizontal shimmer while leaving live-region messaging to the consuming screen.
- Switch exposes checked, disabled, required, invalid, focus, hover, and pressed states with 26×16, 38×24, and 52×32 control sizes.

### Adopt

- Keep the existing local navigation composition and align only observable differences: fine-pointer hover treatment, collapsed interaction geometry, and contextual help for collapsed controls.
- Repair the local skeleton shimmer layer and use it consistently in dashboard loading states.
- Align the local switch geometry and interaction states, then use its large control with a label and description for CV visibility.

### Do Not Adopt

- Do not copy SEED source code, CSS recipes, token names, or brand assets.
- Do not replace working.cv semantic tokens with external token names.
- Do not make publication availability depend only on a client-side switch; server authorization remains authoritative.

### Local Evidence

- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `packages/design-system/src/components/skeleton/skeleton.module.css`
- `packages/design-system/src/components/switch/switch.tsx`
- `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- `apps/web/src/app/(protected)/dashboard/_components/dashboard-skeleton.tsx`

### Provenance

The external components are behavioral and visual evidence only. The implementation remains local to working.cv and uses its own component APIs, semantic tokens, and icon set.
