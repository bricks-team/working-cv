# 문서 탐색 안내

필요한 사실을 가장 가까운 원본에서 한 번에 찾도록 문서를 구성해요. 구현과 테스트가 현재 동작의 최종 근거이며, 문서는 경로와 결정 이유만 설명해요.

| 알고 싶은 내용           | 먼저 볼 곳                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| 저장소 공통 규칙과 명령  | [`AGENTS.md`](../AGENTS.md)                                                                              |
| 서버 구조와 보안 경계    | [`apps/server/AGENTS.md`](../apps/server/AGENTS.md), `apps/server/src/graphql`, `apps/server/src/db`     |
| 웹과 Relay 구조          | [`apps/web/AGENTS.md`](../apps/web/AGENTS.md), `apps/web/src/routes`, `apps/web/src/lib/relay`           |
| 디자인 원칙과 토큰       | [`DESIGN.md`](../DESIGN.md), `packages/design-system/tokens`                                             |
| 컴포넌트 사용 예시       | `docs/storybook/stories`                                                                                 |
| 이력서 문서와 공개 필드  | [`packages/cv-document/AGENTS.md`](../packages/cv-document/AGENTS.md), `apps/server/src/cv-documents.ts` |
| 사용자명 규칙과 예약어   | [`packages/username/AGENTS.md`](../packages/username/AGENTS.md)                                          |
| 외부 사례를 채택한 이유  | [`research/README.md`](../research/README.md)                                                            |
| 실제 검증 명령           | 루트와 각 워크스페이스의 `package.json`                                                                  |
| 테스트 계층과 QA 증거    | [`QUALITY.md`](QUALITY.md)                                                                               |
| 배포·암호화 키·복구 계약 | [`OPERATIONS.md`](OPERATIONS.md)                                                                         |
| MCP 연결과 도구 계약     | [`mcp.md`](mcp.md), `apps/server/src/mcp.ts`, `apps/server/src/oauth-authorization.ts`                   |

새 문서를 만들기 전에 소스, 테스트, 가까운 `AGENTS.md` 또는 기존 연구 노트로 설명할 수 있는지 확인해요. 완료된 계획, 시점별 리뷰, 현재 구현과 중복되는 설명은 Git 기록에 맡기고 저장소에서는 제거해요.
