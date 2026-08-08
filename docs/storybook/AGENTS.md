# Storybook 작업 안내

이 워크스페이스는 디자인 시스템의 컴포넌트 카탈로그예요.

- story는 `docs/storybook/stories`에 두고 컴포넌트 동작 테스트는 디자인 시스템 패키지에 둬요.
- 컴포넌트는 `@working-cv/design-system` public entrypoint에서 가져와요.
- global decorator가 바꾼 `data-theme` 같은 문서 상태는 story마다 정리해요.
- 의미 있는 variant, 상태, light/dark 조합을 보여주고 내부 구현 세부 정보는 control로 노출하지 않아요.
- 라우팅, Relay, 인증과 앱 비즈니스 로직을 추가하지 않아요.

`yarn workspace @working-cv/storybook build`와 `yarn lint`로 검증해요. 동작 변경이 함께 있으면 디자인 시스템 테스트도 실행해요.
