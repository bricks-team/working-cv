# Side navigation padding research

## Review record

- Reviewed: 2026-07-29
- Scope: mobile dashboard navigation spacing and drawer surface ownership

### Source

- [SEED SideNavigation](https://github.com/daangn/seed-design/tree/dev/packages/react/src/components/SideNavigation)

## Findings

SEED keeps the navigation surface edge-to-edge while applying `8px` padding to the header, scrollable content, and footer. Menu items retain their own horizontal padding inside those regions.

### Adopt

- Apply the regional `8px` spacing pattern to the mobile dashboard navigation.
- Keep the outer mobile dialog padding at `0` so the drawer occupies its full width.

### Do Not Adopt

- Do not adopt SEED class names, tokens, or source code.
- Do not make the drawer padding a shared dialog default; it is specific to the mobile dashboard navigation contract.

### Local Evidence

- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`

### Provenance

The SEED component is used as behavioral evidence only. The implementation remains local to working.cv and uses the existing design-system utilities.
