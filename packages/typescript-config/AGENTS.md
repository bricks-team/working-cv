# TypeScript 설정 작업 안내

이 패키지는 모든 워크스페이스가 공유하는 TypeScript 설정을 제공해요.

- `base.json`은 모든 워크스페이스에서 사용할 수 있어야 하고 React 설정은 `react-library.json`에 둬요.
- strict type checking, bundler module resolution, isolated modules와 no-emit 계약을 유지해요.
- 앱 경로, alias, 생성 파일 위치와 패키지 전용 global을 공용 preset에 넣지 않아요.
- preset은 상대 경로 `extends`로 조합하고 배포 대상은 package `files`에 포함해요.

변경 후 루트에서 `yarn typecheck`, `yarn test`, `yarn lint`를 실행해요. 이 패키지만 바꾸면 `typescript-config` commit scope를 사용해요.
