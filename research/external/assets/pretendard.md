# Pretendard font delivery

- Reviewed: 2026-09-26

## Sources

- [github.com v1.3.9](https://github.com/orioncactus/pretendard/tree/v1.3.9)
- [github.com README.md](https://github.com/orioncactus/pretendard/blob/v1.3.9/README.md)
- [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)

## Adopt

Optional font display avoids late layout shifts. Subsets keep unused scripts off the critical path.

## Do Not Adopt

Unpinned URLs and blocking loaders defeat the delivery strategy. Font redistribution requires a license review.

## Provenance

- Pretendard `v1.3.9` uses SIL Open Font License 1.1.
- PostCSS sets the display policy without modifying the installed fonts. The source repository does not duplicate font binaries.

## Local Evidence

- `apps/web/src/routes/__root.tsx`
- `apps/web/postcss.config.mjs`
- `packages/design-system/tokens/scale.css`
