# MCP 연결

원격 MCP 서버는 `https://api.working.cv/mcp`에서 Streamable HTTP로 제공해요. 특정 AI 도구에 종속되지 않으며 원격 Streamable HTTP와 OAuth를 지원하는 MCP 클라이언트에서 같은 URL을 사용해요. OAuth 2.1 승인 과정에서 기존 working.cv 계정으로 로그인하고 읽기와 쓰기 권한을 승인해요. MCP 클라이언트에는 웹 세션이나 소셜 로그인 토큰 대신 working.cv 전용 액세스 토큰을 발급해요.

## 클라이언트 연결

Codex에서는 다음 명령으로 서버를 추가하고 브라우저 인증을 시작해요.

```sh
codex mcp add working-cv --url https://api.working.cv/mcp
codex mcp login working-cv
```

Claude Code에서는 다음 명령으로 서버를 추가한 뒤 대화형 `/mcp` 메뉴에서 인증해요.

```sh
claude mcp add --transport http working-cv https://api.working.cv/mcp
```

GitHub Copilot, Paseo처럼 MCP 설정 화면을 제공하는 클라이언트에서는 전송 방식을 Streamable HTTP로 선택하고 서버 URL `https://api.working.cv/mcp`를 입력해요. 클라이언트가 OAuth를 지원하면 브라우저에서 같은 working.cv 동의 화면으로 연결돼요.

로컬 서버는 URL을 `http://localhost:8787/mcp`로 바꿔서 연결해요. 로컬 웹 앱도 함께 실행해야 로그인과 승인 후 복귀가 가능해요.

## 권한과 도구

- `working-cv:read`는 비공개 이력서, 공개 상태, 조회 통계, 계정 내보내기와 회사·학교 검색을 허용해요.
- `working-cv:write`는 이력서 저장·공개·비공개 전환, 공개 URL과 탐색 공개 설정, 사용자명, 언어, 공유 링크, 프로필·이력서 이미지와 계정 삭제를 허용해요.
- `delete_account`는 `DELETE MY WORKING.CV ACCOUNT` 확인 문자열이 있어야 실행되고 계정의 기존 MCP 승인을 먼저 폐기해요.

비공개 편집 문서와 공개 스냅샷은 서로 다른 저장 계약이에요. `save_cv`는 편집 문서만 저장하고 `publish_cv`가 공개 스냅샷을 갱신해요.

에이전트가 먼저 읽을 공개 진입점은 `https://working.cv/llms.txt`예요. 연결 정보, 도구 분류, 권장 작업 순서와 안전 규칙을 제공하며 정확한 입력 계약은 MCP `tools/list` 응답을 최종 근거로 사용해요.
