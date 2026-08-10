# OAuth 프로필 이미지 R2 수집

- Reviewed: 2026-08-10

### Decision

OAuth 제공자가 준 외부 아바타 URL은 로그인·계정 갱신 시 서버가 허용된 CDN에서만 가져와 기존 R2 아바타 경로(`/api/avatars/:userId`)로 저장해요. 이미 관리 URL이거나 허용 목록 밖·검증 실패면 그대로 두어요.

### Rationale

브라우저 PDF 내보내기는 CORS 없는 외부 아바타 `fetch()`에 실패해요. 같은 출처의 R2 아바타로 바꾸면 UI·공개 CV·PDF가 한 계약을 공유하고, 임의 URL 프록시(SSRF) 계층을 두지 않아도 돼요.

### Local Evidence

- `apps/server/src/avatar-ingest.ts`
- `apps/server/src/avatar-shared.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/avatar.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
