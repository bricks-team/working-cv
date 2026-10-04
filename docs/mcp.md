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

설정 화면을 제공하는 다른 클라이언트에서는 전송 방식을 Streamable HTTP로 선택하고 서버 URL `https://api.working.cv/mcp`를 입력해요. 클라이언트가 OAuth를 지원하면 브라우저에서 같은 working.cv 동의 화면으로 연결돼요.

로컬 서버는 URL을 `http://localhost:8787/mcp`로 바꿔서 연결해요. 로컬 웹 앱도 함께 실행해야 로그인과 승인 후 복귀가 가능해요.

## 권한과 도구

- `working-cv:read`는 비공개 이력서, 공개 상태, 조회 통계, 계정 내보내기, 이미지와 회사·학교 검색을 허용해요.
- `working-cv:edit`는 비공개 이력서 저장, 이미지 업로드, 사용자명과 언어 변경을 허용해요.
- `working-cv:publish`는 공개·비공개 전환, 공개 URL과 탐색 공개 설정, 공유 링크 회전을 허용해요.
- `working-cv:media-delete`는 프로필·이력서 이미지 삭제를 허용해요. 저장된 문서나 복구 가능한 버전이 참조하는 이미지는 삭제하지 않아요.
- `working-cv:account-delete`는 계정 삭제를 허용해요. `delete_account`는 `DELETE MY WORKING.CV ACCOUNT` 확인 문자열도 필요해요.

도구는 발급된 액세스 토큰의 실제 권한을 확인해요. 토큰 발급이나 갱신 때 범위를 줄이면 승인 당시의 넓은 권한을 사용할 수 없어요. 연결 앱의 승인 범위·최근 사용 시각 조회와 승인 철회는 소유자 세션으로 보호한 GraphQL의 `viewer.connections`와 `revokeOAuthConnection`이 제공해요. 웹의 MCP 화면은 연결 안내를 제공하며 연결 앱 관리 UI는 제공하지 않아요.

계정 삭제는 웹과 MCP 모두 접근 차단 상태를 먼저 저장한 뒤 세션, MCP 승인, 이미지와 계정 데이터를 정리해요. 외부 저장소 정리에 실패하면 삭제 요청을 유지하고 15분마다 재시도해요. MCP 응답의 `status: "pending"`은 삭제 요청이 접수되어 정리 중임을 뜻해요.

비공개 편집 문서와 공개 스냅샷은 서로 다른 저장 계약이에요. 먼저 `get_cv`로 문서와 `revision`을 읽고 `save_cv`에 문서와 `expectedRevision`을 전달해요. 최초 저장은 `expectedRevision: 0`을 사용해요. `CONFLICT` 오류가 나면 최신 문서를 다시 읽고 사용자의 변경과 합친 뒤 재시도해요.

`save_cv`는 편집 문서만 저장해요. `publish_cv`에는 공개할 저장본의 `expectedRevision`, 명시적인 `publicUrlEnabled`, 마지막 `get_cv`의 공개 상태인 `expectedPublication`을 전달해요. `expectedPublication`은 공개 상태의 `shareToken`과 `publicUrlEnabled`이며, 비공개라면 `null`이에요. 공개 상태나 공유 링크가 바뀌면 최신 상태를 확인한 뒤 다시 승인받아요. 서버가 해당 저장본에서 공개 가능한 내용을 추출하므로 별도 공개 본문을 직접 전송하지 않아요.

에이전트가 먼저 읽을 공개 진입점은 `https://working.cv/llms.txt`예요. 연결 정보, 도구 분류, 권장 작업 순서와 안전 규칙을 제공하며 정확한 입력 계약은 MCP `tools/list` 응답을 최종 근거로 사용해요.
