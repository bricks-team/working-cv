# Sonner Toast Motion

- Reviewed: 2026-08-08

### Sources

- [Sonner repository](https://github.com/emilkowalski/sonner)
- [Sonner toast styles at reviewed revision](https://github.com/emilkowalski/sonner/blob/45d894085af8ca8421912789a8f5a4ac4ac3d0ea/src/styles.css)

### Adopt

- Keep a dismissed toast mounted briefly so opacity and transform can complete an exit transition.
- Animate toast presence with transform and opacity, and keep dismissal faster than entry.
- Position the toast against viewport offsets without changing document layout.

### Do Not Adopt

- Do not add the Sonner runtime dependency, stack multiple notifications, copy its source, or reuse its CSS variables and token names.
- Keep the existing Working CV provider API, semantic color tokens, single-message replacement behavior, and interaction pause behavior.

### Provenance

- Sonner is MIT licensed. This note records behavior observed at revision `45d894085af8ca8421912789a8f5a4ac4ac3d0ea`; the local implementation is independently written with repository-owned tokens and component contracts.

### Local Evidence

- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/snackbar/snackbar.test.tsx`
