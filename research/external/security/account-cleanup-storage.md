# 계정 삭제 저장소 경계

- Reviewed: 2026-09-26

### Sources

- [Cloudflare Workers OAuth Provider source](https://github.com/cloudflare/workers-oauth-provider/blob/main/src/oauth-provider.ts)
- [Cloudflare Workers KV limits](https://developers.cloudflare.com/kv/platform/limits/)
- [Cloudflare Workers KV list keys](https://developers.cloudflare.com/kv/api/list-keys/)
- [Better Auth session management](https://better-auth.com/docs/concepts/session-management)

### Adopt

- 세션의 소유권 원본은 D1이며 계정 삭제 시 사용자 조건의 단일 SQL과 외래키로 철회해요.
- 계정 삭제 전용 OAuth 정리는 `token:<userId>:`, `grant:<userId>:`와 앱의 사용 기록을 작은 페이지로 처리해요. 설치된 OAuth Provider의 `revokeGrant`는 연결된 모든 토큰을 한 호출에서 순회하므로 계정 일괄 정리에는 직접 호출하지 않아요.
- KV 목록은 UTF-8 사전순이며 빈 페이지에도 다음 cursor가 있을 수 있어요. `list_complete`와 반환 cursor로 진행하고, 삭제 실패 시 계정의 삭제 요청 표시를 유지해요.
- 계정 5개, OAuth prefix별 5개를 처리해 같은 cron의 이미지·아바타·쓰기 journal 작업과 실행 예산을 나눠요. 순회 정보는 암호화하고 24시간 TTL을 적용해요. 키 교체로 읽을 수 없는 진행 정보는 처음부터 다시 순회해요.
- KV 목록 지연을 시간 상한으로 가정하지 않아요. 계정 표시와 삭제 명부는 접근을 즉시 차단하고, 쓰기 journal과 반복되는 소유자 없는 OAuth 데이터 순회가 늦게 나타난 객체를 정리해요. 활성 계정의 키는 정리하지 않아요.

### Do Not Adopt

- 대기 시간이 지나거나 KV 목록 한 번이 비었다는 이유만으로 전 세계 모든 복제본에서 물리적 삭제가 끝났다고 판단하지 않아요.
- 운영 정리 진행 정보에 세션·토큰·사용자 식별자를 평문으로 남기지 않아요.

### Provenance

- 키 형식과 철회 동작은 설치된 `@cloudflare/workers-oauth-provider` 0.10.3의 `dist/oauth-provider.js`와 공식 저장소를 함께 확인했어요. 이 부분은 SDK 내부 저장 계약에 의존하므로 업그레이드할 때 관련 회귀를 확인해요. 외부 구현 코드는 복사하지 않아요.

### Local Evidence

- `apps/server/src/account.ts`
- `apps/server/src/account-cleanup.test.ts`
- `apps/server/src/cleanup-progress.ts`
- `apps/server/src/oauth-connections.ts`
- `apps/server/src/auth-storage.ts`
- `apps/server/src/auth-storage.test.ts`
- `apps/server/src/entry.test.ts`
