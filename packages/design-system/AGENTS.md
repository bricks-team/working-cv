# 디자인 시스템 작업 안내

이 패키지는 공용 컴포넌트와 디자인 토큰을 제공해요. 시각 기준은 [`DESIGN.md`](../../DESIGN.md)와 `tokens/`예요.

- 포커스, 키보드, dismiss, position 동작이 필요하면 Base UI primitive를 우선 사용해요.
- 앱 runtime, Relay, 앱 문구, 라우트와 비즈니스 로직을 가져오지 않아요.
- 하드코딩한 제품 색상 대신 semantic token을 사용하고 `[data-theme="dark"]` 계약을 유지해요.
- DOM props와 ref, 접근 가능한 이름, focus-visible 상태를 보존해요.
- 새 컴포넌트는 kebab-case 폴더에 구현과 `index.ts`를 두고 `src/index.ts`에서 export해요.
- 테스트는 상호작용, 접근성, 복잡한 상태 전이와 공용 API 회귀만 보호해요. 의미 있는 시각 상태는 Storybook에 추가해요.

`yarn workspace @working-cv/design-system test`, `typecheck`, `yarn workspace @working-cv/storybook build`, `yarn lint`로 검증해요.
