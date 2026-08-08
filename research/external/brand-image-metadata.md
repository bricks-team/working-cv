# Brand Image Metadata

- Reviewed: 2026-08-08

### Sources

- [Open Graph protocol — structured image properties](https://ogp.me/)
- [MDN — favicon](https://developer.mozilla.org/en-US/docs/Glossary/Favicon)
- [MDN — link element icon sizing](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)

### Adopt

- Keep explicit Open Graph image type, width, height, and descriptive alternative text.
- Provide SVG, 16px PNG, 32px PNG, ICO, and 180px Apple touch icon variants for browser and device contexts.
- Preserve the supplied vector paths as the source of truth and generate raster derivatives deterministically.
- Use the complete W.CV wordmark by itself at the center of a white social preview and its W glyph in square favicon contexts where the full mark would become illegible.

### Do Not Adopt

- Do not copy third-party brand assets, image composition, source, APIs, or visual tokens.
- Do not stretch or reshape the supplied vector paths to fill a square favicon.
- Do not use font-dependent text as the favicon mark.

### Provenance

- `apps/web/brand/w-cv.svg` is an exact repository copy of the user-provided `~/Desktop/w.cv.svg` asset. MDN and the Open Graph protocol were reviewed only for browser metadata behavior. All composition and generation code is independently implemented for Working CV.

### Local Evidence

- `apps/web/brand/w-cv.svg`
- `apps/web/scripts/generate-brand-assets.mjs`
- `apps/web/index.html`
- `apps/web/src/brand-metadata.test.ts`
