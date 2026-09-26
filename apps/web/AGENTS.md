# 웹 작업 안내

이 워크스페이스는 Vite와 TanStack Start/Router/Form을 사용하는 SSR 앱이며 Cloudflare Worker로 배포해요.

## 구조

- 서버 상태는 Relay로 다뤄요. 페이지 또는 페이지 루트가 쿼리를 소유하고, 공유 자식이 독립적인 데이터 요구를 가지면 fragment를 선언해요.
- GraphQL 문서는 소유 화면이나 훅 옆의 `*.graphql.ts`에 두고 런타임 코드는 생성된 artifact를 가져와요.
- 인증과 API는 `VITE_SERVER_URL`의 서버 HTTP 경계를 통해 접근해요. DB와 서버 비밀 값을 앱에 추가하지 않아요.
- 공개 API 주소는 `.env.development`와 `.env.production`에 명시해요. 로컬 재정의는 Git에서 제외되는 `.env.local`을 사용하며, 주소가 없거나 유효하지 않으면 개발 서버와 빌드를 시작하지 않아요.
- 라우트는 `src/routes`에 두고 라우트 전용 코드는 `-components`, `-hooks`처럼 `-` 접두 폴더에 둬요.
- 공용 UI와 아이콘은 각각 `@working-cv/design-system`, `@working-cv/icon`을 먼저 사용해요.
- 사용자 문구는 `messages/en.json`, `messages/ko.json`, `messages/ja.json`, `messages/zh-Hans.json`, `messages/zh-Hant.json`을 함께 갱신하고 Paraglide API로 읽어요.
- 테마의 첫 페인트 처리는 `src/lib/theme.ts`, 런타임 변경은 `ThemeProvider`가 소유해요.

## 생성과 검증

- GraphQL 변경 후 `yarn workspace @working-cv/web relay`를 실행하고 생성 파일은 직접 편집하지 않아요.
- 인증, 온보딩, 대시보드, 공개 이력서, locale, 테마 흐름을 바꾸면 `yarn test:e2e`를 실행해요.
