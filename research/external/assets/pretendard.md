# Pretendard Font Delivery

- Reviewed: 2026-08-02

### Sources

- [Official Pretendard `v1.3.9` repository snapshot](https://github.com/orioncactus/pretendard/tree/v1.3.9)
- [Official `v1.3.9` usage instructions](https://github.com/orioncactus/pretendard/blob/v1.3.9/README.md)
- [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)

The official `v1.3.9` instructions continue to publish the pinned jsDelivr URL used by the application for the variable dynamic-subset stylesheet. The tag remains the latest official release and is immutable.

### Adopt

- Load the pinned `v1.3.9` variable dynamic-subset stylesheet from the official documented jsDelivr path.
- Keep `Pretendard Variable` first in the shared sans-serif stack with Korean and system fallbacks.
- Preconnect to the stylesheet origin while keeping content readable when the CDN is cold or unavailable.
- Exercise the blocked-font fallback in the browser regression workflow.

### Do Not Adopt

- Do not use an unpinned latest URL, block rendering on JavaScript font loading, or remove system fallbacks.
- Do not copy font binaries into this repository without a separate asset and license review.
- Do not infer fallback metric overrides without measured browser evidence.

### Provenance

Pretendard `v1.3.9` is distributed under the SIL Open Font License 1.1 with the reserved font name Pretendard. The application links the official hosted stylesheet; no font files are copied into this repository.

### Local Evidence

- `apps/web/index.html`
- `apps/web/e2e/critical-workflows.spec.ts`
- `packages/design-system/tokens/scale.css`
- `packages/design-system/tokens/tokens.test.ts`
- `DESIGN.md`
