# 의존성 런타임 계약

- Reviewed: 2026-10-18

### Sources

- [Cloudflare OAuth Provider 1.x 마이그레이션](https://github.com/cloudflare/workers-oauth-provider/blob/main/docs/migration-1.x.md)
- [Rolldown 청크 그룹](https://rolldown.rs/reference/OutputOptions.codeSplitting)
- [TanStack Start 서버 함수](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions)
- [Better Auth 데이터베이스 계약](https://www.better-auth.com/docs/concepts/database)

### Adopt

- OAuth Provider의 canonical resource는 검증된 `BETTER_AUTH_URL` origin의 `/mcp`로 고정해요. 같은 바인딩의 헬퍼와 요청 처리기는 같은 옵션과 소유자 보호 KV를 사용해요.
- OAuth 인가 코드는 S256 PKCE만 허용하고 다른 리소스를 대상으로 한 인가는 거부해요.
- SSR 세션의 응답 헤더 변경은 `setResponseHeader`와 `appendResponseHeader`를 사용해요. 읽기 전용 헤더 스냅샷을 수정하지 않아요.
- React, Motion, Zod와 UI primitive 런타임은 명시적인 공용 청크로 분리해 기존 JavaScript 청크 크기 제한을 유지해요.
- Better Auth 스키마 검사에 맞춰 nullable `account.password` 열을 유지해요. 소셜 로그인 설정은 비밀번호 로그인을 활성화하지 않아요.

### Do Not Adopt

- 요청 Host 헤더로 토큰 audience를 바꾸거나 다른 리소스의 grant를 허용하지 않아요.
- SDK 스키마 검사를 비활성화하지 않아요.

### Provenance

- 설치된 OAuth Provider 1.2.3의 마이그레이션 문서와 TanStack Start 1.169.3의 공개 API, Better Auth 1.7.10의 스키마 계약을 확인했어요. 예제 코드와 사용자 데이터는 복사하지 않아요.

### Local Evidence

- `apps/server/src/entry.ts`
- `apps/server/src/entry-oauth.test.ts`
- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0013_auth-account-password.sql`
- `apps/server/src/auth-session.test.ts`
- `apps/web/vite.config.ts`
- `apps/web/scripts/verify-client-bundle.mjs`
- `apps/web/src/lib/session.functions.ts`
- `apps/web/src/lib/session.functions.test.ts`
