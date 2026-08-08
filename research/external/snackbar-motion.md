# 스낵바 모션

- Reviewed: 2026-08-08

### Sources

- [Base UI Toast](https://base-ui.com/react/components/toast)

### Adopt

- 알림의 높이와 누적 위치는 primitive가 측정하고 CSS 변수로 전달해요.
- 스택 이동과 진입, 퇴장은 `transform`과 `opacity`만 전환해요.
- 포커스와 hover 중 자동 닫기 일시 정지, F6 탐색, swipe dismiss 동작을 사용해요.

### Do Not Adopt

- 여러 알림을 겹쳐 축소하는 시각 효과는 정보 확인을 방해하므로 사용하지 않아요.
- 외부 예제의 색상, 간격, 그림자와 클래스 이름은 복사하지 않아요.

### Provenance

- Base UI 1.6 문서에서 공개한 동작과 CSS 변수 계약만 참고하고 구현은 프로젝트 토큰으로 작성해요.

### Local Evidence

- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
- `apps/web/e2e/critical-workflows.spec.ts`
