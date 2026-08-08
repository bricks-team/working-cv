# Brand Image Metadata

- Reviewed: 2026-08-08

### Sources

- [Open Graph protocol — structured image properties](https://ogp.me/)
- [Google Search Central — favicon guidelines](https://developers.google.com/search/docs/appearance/favicon-in-search)
- [MDN — favicon](https://developer.mozilla.org/en-US/docs/Glossary/Favicon)
- [MDN — link element icon sizing](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)

### Adopt

- Keep explicit Open Graph image type, width, height, and descriptive alternative text.
- Provide SVG, 16px PNG, 32px PNG, ICO, and 180px Apple touch icon variants for browser and device contexts.
- Use one square source of truth for the product UI, favicon, touch icon, and social preview.
- Keep the mark square, simple, and recognizable at 16px, with approximately 20% internal safe space around its custom geometry.
- Generate raster derivatives deterministically and keep the Open Graph composition to the centered mark only.

### Do Not Adopt

- Do not copy third-party brand assets, image composition, source, APIs, or visual tokens.
- Do not use the previous font-derived W.CV outline or render font-dependent text into the mark.
- Do not add taglines, URLs, cards, or other text to the social preview.

### Provenance

- `apps/web/brand/w-cv.svg` replaces the user-provided font-derived outline with independently authored geometric SVG paths. Google Search Central, MDN, and the Open Graph protocol were reviewed only for image shape and metadata behavior. No third-party visual asset, source, or token was copied.

### Local Evidence

- `apps/web/brand/w-cv.svg`
- `packages/icon/src/components/working-cv-logo.tsx`
- `apps/web/scripts/generate-brand-assets.mjs`
- `apps/web/index.html`
- `apps/web/src/brand-metadata.test.ts`
