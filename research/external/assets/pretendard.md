# Pretendard font delivery

- Reviewed: 2026-09-26

## Sources

- [github.com v1.3.9](https://github.com/orioncactus/pretendard/tree/v1.3.9)
- [github.com README.md](https://github.com/orioncactus/pretendard/blob/v1.3.9/README.md)
- [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)

## Adopt

- Bundle the variable dynamic-subset stylesheet from pinned `pretendard@1.3.9` and serve it from the same origin.
- Let the browser fetch only the character subsets that the page needs. Keep Korean and system fallbacks after `Pretendard Variable`.
- Use `font-display: optional` so a late font download does not shift text that already uses a fallback.
- Verify layout shifts when font requests fail.

## Do Not Adopt

- Do not use latest-version URLs, blocking JavaScript loaders, or unmeasured metric overrides.
- Do not copy font binaries without a license review.

## Provenance

- Pretendard `v1.3.9` uses SIL Open Font License 1.1.
- Vite changes the stylesheet's display policy without modifying the installed fonts. The source repository does not duplicate font binaries.

## Local Evidence

- `apps/web/src/routes/__root.tsx`
- `apps/web/vite.config.ts`
- `packages/design-system/tokens/scale.css`
- `DESIGN.md`
