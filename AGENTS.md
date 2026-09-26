# 작업 안내

가장 가까운 `AGENTS.md`를 먼저 따라요. 루트 문서는 공통 규칙과 탐색 경로만 제공하고, 세부 규칙은 각 워크스페이스 문서에 둬요. 저장소를 탐색하기 전 [`docs/README.md`](docs/README.md)의 경로 표를 확인해요.

## 핵심 원칙

- `main`에 직접 푸시하지 않아요. `<type>/<description>` 브랜치와 PR을 사용해요.
- 커밋은 Conventional Commits 형식을 사용하고 scope를 반드시 적어요. 허용 scope는 `web`, `ui`, `icon`, `typescript-config`, `root`예요. 서버 전용 변경은 `root`를 사용해요.
- 패키지 매니저는 yarn, 포매터는 Oxfmt, 린터는 Oxlint를 사용해요.
- 코드와 코드 주석은 영어로 작성해요. 문서는 한국어 해요체로 작성하되 법적 문서는 공식적인 합니다체로 작성해요. 한국어 문장에서 em dash(U+2014)를 사용하지 않아요.
- 문서는 현재 계약과 결정만 설명해요. 변경 이력, 과거 상태와 완료된 계획은 Git 기록에 맡겨요.
- 사용자가 없는 프로젝트이므로 하위 호환 계층, 임시 리디렉션, 사용하지 않는 환경 변수와 문서를 남기지 않아요.
- 생성 파일은 직접 편집하지 않아요. `**/__generated__/**`, `schema.graphql`, Drizzle 메타데이터는 생성 명령으로 갱신해요.
- 설명용 주석은 지워요. 외부 계약이나 이해하기 어려운 불변 조건만 JSDoc으로 남겨요.
- 원격 D1, 배포, 비밀 값, 외부 시스템은 사용자가 명시적으로 요청한 범위에서만 변경해요.

## 저장소 지도

| 경로                         | 역할                                                    | 추가 지침                                                                      |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `apps/server`                | Cloudflare Worker, Better Auth, Pothos/Yoga GraphQL, D1 | [`apps/server/AGENTS.md`](apps/server/AGENTS.md)                               |
| `apps/web`                   | Vite, TanStack Router/Form, Relay 웹 앱                 | [`apps/web/AGENTS.md`](apps/web/AGENTS.md)                                     |
| `packages/design-system`     | 공용 컴포넌트와 토큰                                    | [`packages/design-system/AGENTS.md`](packages/design-system/AGENTS.md)         |
| `packages/icon`              | 공용 SVG 아이콘과 워드마크                              | [`packages/icon/AGENTS.md`](packages/icon/AGENTS.md)                           |
| `packages/typescript-config` | 공용 TypeScript 설정                                    | [`packages/typescript-config/AGENTS.md`](packages/typescript-config/AGENTS.md) |
| `packages/cv-document`       | 웹·서버·MCP 공용 이력서 문서 계약                       | [`packages/cv-document/AGENTS.md`](packages/cv-document/AGENTS.md)             |
| `packages/username`          | 사용자명 형식과 예약어 판정                             | [`packages/username/AGENTS.md`](packages/username/AGENTS.md)                   |
| `docs/storybook`             | 디자인 시스템 카탈로그                                  | [`docs/storybook/AGENTS.md`](docs/storybook/AGENTS.md)                         |
| `research`                   | 현재 결정에 필요한 외부 근거                            | [`research/README.md`](research/README.md)                                     |

## 구현 규칙

- 서버 상태는 GraphQL과 Relay로 다뤄요. 페이지가 쿼리를 소유하고 자식 컴포넌트는 필요한 경우 fragment를 선언해요.
- 디자인 시스템에 같은 역할의 컴포넌트가 있으면 앱에서 다시 만들지 않아요.
- 외부 사례는 1차 자료로 확인하고 `research/`에 채택 여부, 출처 제약, 로컬 근거를 기록해요.
- 파일과 디렉터리는 kebab-case, React 컴포넌트는 PascalCase, 함수와 변수는 camelCase를 사용해요.
- 관련 없는 변경을 섞지 않고, 사용자 변경이 있는 작업 트리에서는 해당 파일을 보존해요.
- 단위 테스트는 소스 옆 `*.test.*`, 타입 계약은 `*.type-test.*`, Playwright는 `e2e/*.spec.ts`에 둬요.

## 검증

| 목적                    | 명령                                                 |
| ----------------------- | ---------------------------------------------------- |
| 정적 검사와 타입 검사   | `yarn verify`                                        |
| 전체 단위 테스트        | `yarn test`                                          |
| D1 스키마와 쿼리 계약   | `yarn workspace @working-cv/server test:integration` |
| 로컬 브라우저 핵심 흐름 | `yarn test:e2e`                                      |

보안, 인증, 데이터 손실, 마이그레이션과 외부 계약은 반드시 테스트해요. 접근성, 키보드 동작, 복잡한 상태 전이와 실제 회귀는 유지해요. 단순 렌더링, CSS 클래스 목록, 프레임워크 기본 동작은 테스트하지 않아요.

## GitHub 작업

- 변경 파일만 명시적으로 stage하고 생성 파일은 소스 계약이 바뀐 경우에만 포함해요.
- PR 제목은 영어 Conventional Commit 형식과 허용 scope를 사용하고, 설명도 영어로 작성해요.
- 리뷰 의견을 처리하면 답변을 먼저 남기고 해당 스레드를 resolve해요.
- 모든 필수 CI가 통과한 뒤에만 병합해요.
