# Cloudflare Kumo Design System

## Review record

- Reviewed: 2026-07-26
- Scope: component architecture, semantic styling, accessibility contracts, structural exports, and test organization
- Primary source: <https://github.com/cloudflare/kumo>
- Repository guidance: <https://raw.githubusercontent.com/cloudflare/kumo/main/AGENTS.md>
- Component-library guidance: <https://raw.githubusercontent.com/cloudflare/kumo/main/packages/kumo/AGENTS.md>

### Source

- [Kumo repository](https://github.com/cloudflare/kumo)
- [Kumo repository guidance](https://raw.githubusercontent.com/cloudflare/kumo/main/AGENTS.md)
- [Kumo component-library guidance](https://raw.githubusercontent.com/cloudflare/kumo/main/packages/kumo/AGENTS.md)

Kumo documents an accessible React component library built on Base UI. Its component guidance emphasizes semantic tokens, automatic theme adaptation, component-local tests, structural export tests, focused fixtures, and separate browser tests. Its testing guidance explicitly treats coverage as a set of interaction and public-contract checks rather than a requirement to test every implementation detail.

### Adopt

- Keep interaction-heavy components on Base UI primitives for focus management, keyboard navigation, dismissal, and positioning.
- Use semantic tokens for product surfaces, foregrounds, borders, and interaction states.
- Prefer role-, label-, description-, focus-, form-, and state-based assertions over DOM shape or complete class-string assertions.
- Add structural checks for the public design-system barrel and package entry points.
- Keep browser tests separate from unit and component tests, and remove duplicate lower-layer assertions.
- Use focused, deterministic fixtures and assert results at the boundary under test.
- Adapt Kumo's Loader pattern of an SVG track plus an animated partial arc for compact loading feedback, while retaining working.cv's semantic size tokens and native `output` status element.

### Do Not Adopt

- Do not copy Kumo source code, token names, brand styling, component APIs, or package dependencies.
- Do not replace working.cv's Pretendard typography, six-step control scale, monochrome product identity, or existing light/dark semantic token contract.
- Do not add components only to match Kumo's catalog.
- Do not use screenshot snapshots as a substitute for accessibility and interaction contracts.
- Do not copy Kumo's Loader source, token names, animation timings, or package dependency; the local spinner independently implements the same loading affordance and adds a reduced-motion static arc fallback.

### Local Evidence

- Design-system contract: `specs/packages/design-system.md`
- Product visual contract: `DESIGN.md`
- Component source: `packages/design-system/src/components/`
- Token source: `packages/design-system/tokens/`
- Component tests: `packages/design-system/src/components/`
- Structural and source-quality tests: `packages/design-system/src/exports.test.ts` and `packages/design-system/tokens/`
- Browser workflows: `apps/web/e2e/critical-workflows.spec.ts`
- Spinner implementation and contract tests: `packages/design-system/src/components/spinner/spinner.tsx` and `packages/design-system/src/components/spinner/spinner.test.tsx`

### Provenance

Kumo is used as behavioral and testing evidence only. No Kumo source code or proprietary asset is copied. Local implementation remains independently maintained under the repository's existing design and licensing constraints.
