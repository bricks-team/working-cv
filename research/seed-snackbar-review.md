# SEED Snackbar Review

### Provenance

- Reviewed: 2026-07-29
- Source type: primary design-system documentation

### Sources

- [SEED Design Snackbar](https://seed-design.io/react/components/snackbar)

### Behavioral evidence

SEED describes a snackbar as temporary bottom-of-screen feedback for a state or result. Its documented API supports positive and critical variants, one current message managed through a provider/adapter, automatic timeout, manual close, pause-on-interaction, and immediate replacement or queued strategies.

### Adopt

- A provider and imperative adapter for feedback initiated by asynchronous saves.
- A single current message that replaces an older message immediately.
- Positive status semantics for successful saves and critical alert semantics for failures.
- Automatic dismissal with pause while the user interacts.
- Bottom positioning with safe-area spacing and a close action.

### Do Not Adopt

- SEED packages, imports, source code, icons, CSS, token names, or branding.
- Queued messages for dashboard saves; repeated saves should keep the latest result visible.
- A separate snackbar error surface; existing dashboard Callout errors remain colocated with the editor.

### Local Evidence

- Snackbar implementation: `packages/design-system/src/components/snackbar/snackbar.tsx`
- Snackbar behavior tests: `packages/design-system/src/components/snackbar/snackbar.test.tsx`
- Save success wiring: `apps/web/src/app/(protected)/dashboard/_components/encrypted-dashboard-editor.tsx`
- Mutation completion handling: `apps/web/src/hooks/use-encrypted-cv-mutations.ts`
