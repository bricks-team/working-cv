# 인사이트 로딩 경계

- Reviewed: 2026-09-22

### Sources

- [TanStack Router 데이터 로딩](https://tanstack.com/router/latest/docs/guide/data-loading)
- [React useDeferredValue](https://react.dev/reference/react/useDeferredValue)
- [React Suspense](https://react.dev/reference/react/Suspense)

### Adopt

- 인증과 계정 정보는 진입 로더가 소유하고, 기간별 통계는 페이지의 Relay 쿼리가 소유해요. 검색값만 바뀌는 같은 페이지 이동에는 인증 로더를 다시 실행하지 않아요. 페이지에 다시 진입하면 인증을 확인해요.
- 통계의 Suspense 경계는 내비게이션 바깥이 아니라 편집 패널 안에 둬요. 초기 통계 요청 중에도 내비게이션을 사용할 수 있고, 기간 전환 중에는 이전 통계를 유지하면서 로딩 상태를 알리도록 해요.
- 차트의 프레임·여백과 분류 목록의 행 높이를 실제 콘텐츠와 공유해요. 목록 전체를 큰 사각형으로 대체하지 않아요. 브라우저에서 패널·카드·차트·분류 행의 위치와 크기를 로딩 전후 비교해요.

### Do Not Adopt

- 패널 외곽이 같다는 사실만으로 내부 스켈레톤 검증을 대신하지 않아요.
- 통계 API만 늦추는 테스트로 인증 로더의 대기 상태까지 검증했다고 판단하지 않아요. 지연된 세션 요청과 내비게이션 상태 보존도 별도로 검증해요.

### Provenance

- 공식 API의 로딩 경계와 상태 보존 계약을 참고해요. 외부 코드나 시각 자산은 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/insights.tsx`
- `apps/web/e2e/insights.spec.ts`
