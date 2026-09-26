# Pretendard 전달 방식

- Reviewed: 2026-09-26

### Sources

- [Pretendard `v1.3.9` 저장소](https://github.com/orioncactus/pretendard/tree/v1.3.9)
- [`v1.3.9` 사용 안내](https://github.com/orioncactus/pretendard/blob/v1.3.9/README.md)
- [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE)

### Adopt

- 고정된 `pretendard@1.3.9` 패키지의 variable dynamic-subset stylesheet를 빌드에 포함해 같은 출처에서 제공해요. 브라우저는 화면에 필요한 문자 범위의 글꼴 파일만 내려받아요.
- 공용 sans stack에서 `Pretendard Variable` 뒤에 한국어와 system fallback을 둬요.
- `font-display: swap`과 fallback 글꼴로 글꼴 다운로드 중에도 내용을 읽을 수 있게 해요.
- 브라우저 회귀 검사에서 font 요청이 막힌 경우의 layout shift를 확인해요.

### Do Not Adopt

- latest URL, JavaScript 기반 blocking font loader와 측정하지 않은 metric override를 사용하지 않아요.
- 별도 license 검토 없이 font binary를 저장소에 복사하지 않아요.

### Provenance

- Pretendard `v1.3.9`는 SIL Open Font License 1.1을 사용해요. 설치된 패키지의 stylesheet와 글꼴을 수정 없이 빌드 산출물로 제공하며 소스 저장소에 별도 바이너리를 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/__root.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
- `packages/design-system/tokens/scale.css`
- `DESIGN.md`
