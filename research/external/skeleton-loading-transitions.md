# Skeleton Loading Transitions

- Reviewed: 2026-08-08

### Sources

- [SEED loading guidance](https://seed-design.io/patterns/loading)
- [SEED Skeleton specification](https://seed-design.io/components/skeleton)
- [Kumo Skeleton Line documentation](https://kumo-ui.com/components/skeleton-line/)
- [Kumo Skeleton Line source](https://github.com/cloudflare/kumo/blob/main/packages/kumo/src/components/loader/skeleton-line.tsx)

### Adopt

- Do not show an artificial skeleton for dashboard section changes that complete in under one second.
- Keep actual loading skeleton geometry aligned with the content it replaces.
- Reveal content after a real loading boundary with a short opacity-only animation that is disabled for reduced motion.

### Do Not Adopt

- Do not add randomized skeleton dimensions or timing to structural dashboard placeholders.
- Do not delay ready content to guarantee a minimum skeleton display time.
- Do not copy SEED or Kumo source, CSS, component APIs, token names, or visual branding.

### Provenance

- SEED documents behavioral guidance and a 1.5-second shimmer specification. Kumo is MIT licensed and was reviewed from its public documentation and current main-branch source. The local transition is independently implemented with Working CV tokens and does not reproduce either library's source.

### Local Evidence

- `apps/web/src/routes/dashboard/-components/encrypted-dashboard-editor.module.css`
- `apps/web/src/routes/dashboard/-components/encrypted-dashboard-editor.tsx`
- `apps/web/src/routes/dashboard/-hooks/use-dashboard-section-transition.ts`
