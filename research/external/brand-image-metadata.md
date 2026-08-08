# 브랜드 이미지 metadata

- Reviewed: 2026-08-08

### Sources

- [Open Graph structured image properties](https://ogp.me/)
- [MDN favicon](https://developer.mozilla.org/en-US/docs/Glossary/Favicon)
- [MDN icon sizing](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)

### Adopt

- Open Graph image type, width, height와 대체 텍스트를 명시해요.
- 브라우저와 기기에 맞게 SVG, 16px·32px PNG, ICO와 180px Apple touch icon을 생성해요.
- 제공된 vector path를 원본으로 사용하고 raster derivative를 결정론적으로 생성해요.
- 흰 social preview 중앙에는 W.CV wordmark만 두고 작은 정사각 favicon에는 읽을 수 있는 W glyph를 사용해요.

### Do Not Adopt

- 제3자 brand asset, composition, API와 visual token을 복사하지 않아요.
- 원본 vector path를 정사각형에 맞추기 위해 늘리거나 변형하지 않아요.

### Provenance

- `apps/web/brand/w-cv.svg`는 사용자가 제공한 원본이에요. 외부 문서는 metadata 동작만 판단하는 데 사용하고 생성 코드는 독립적으로 구현해요.

### Local Evidence

- `apps/web/brand/w-cv.svg`
- `apps/web/scripts/generate-brand-assets.mjs`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/brand-metadata.test.ts`
