# Pretendard 전달 방식

- Reviewed: 2026-08-02

### Sources

- [Pretendard `v1.3.9` 저장소](https://github.com/orioncactus/pretendard/tree/v1.3.9)
- [`v1.3.9` 사용 안내](https://github.com/orioncactus/pretendard/blob/v1.3.9/README.md)
- [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)

### Adopt

- 공식 문서의 고정된 `v1.3.9` variable dynamic-subset stylesheet를 사용해요.
- 공용 sans stack에서 `Pretendard Variable` 뒤에 한국어와 system fallback을 둬요.
- stylesheet origin에 preconnect하고 CDN이 실패해도 내용을 읽을 수 있게 해요.
- 브라우저 회귀 검사에서 font 요청이 막힌 경우의 layout shift를 확인해요.

### Do Not Adopt

- latest URL, JavaScript 기반 blocking font loader와 측정하지 않은 metric override를 사용하지 않아요.
- 별도 license 검토 없이 font binary를 저장소에 복사하지 않아요.

### Provenance

- Pretendard `v1.3.9`는 SIL Open Font License 1.1을 사용해요. 저장소는 공식 stylesheet에 link하며 font file을 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/__root.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
- `packages/design-system/tokens/scale.css`
- `DESIGN.md`
