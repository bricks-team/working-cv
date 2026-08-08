# Tabler Chevron Down

- Reviewed: 2026-08-08

### Sources

- [Tabler Icons](https://tabler.io/icons)
- [Chevron Down source at reviewed revision](https://github.com/tabler/tabler-icons/blob/7007ad520bf85301bc464501d03619487369559f/icons/outline/chevron-down.svg)

### Adopt

- Use the 24-by-24 outline chevron-down geometry for the dashboard account menu disclosure affordance.
- Rotate the single chevron to communicate the menu's open state.

### Do Not Adopt

- Do not add the Tabler package, copy its component API, or introduce Tabler class and token names.

### Provenance

- Tabler Icons is MIT licensed. The SVG path was adapted at revision `7007ad520bf85301bc464501d03619487369559f` into the existing Working CV icon wrapper and accessibility contract.

### Local Evidence

- `packages/icon/src/components/chevron-down-icon.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-navigation-content.tsx`
