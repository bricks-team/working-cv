# Brand image metadata

- Reviewed: 2026-08-08

### Sources

- [Open Graph structured image properties](https://ogp.me/)
- [MDN favicon](https://developer.mozilla.org/en-US/docs/Glossary/Favicon)
- [MDN icon sizing](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)

### Adopt

- Declare Open Graph image type, width, height, and alternate text.
- Generate SVG, 16px and 32px PNG, ICO, and 180px Apple touch icons from the supplied vectors.
- Generate the same raster images from the same inputs. Center the WORKING.CV wordmark on the white social preview. Use W.CV for square favicons.

### Do Not Adopt

- Do not copy third-party brand assets, composition, APIs, or visual tokens.
- Do not stretch source vectors to fit a square.

### Provenance

- The user supplied `apps/web/brand/w-cv.svg`.
- External sources establish metadata behavior only. The repository owns independent generation code.

### Local Evidence

- `apps/web/brand/w-cv.svg`
- `apps/web/scripts/generate-brand-assets.mjs`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/brand-metadata.test.ts`
