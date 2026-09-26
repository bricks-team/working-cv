# OAuth 프로필 이미지 R2 수집

- Reviewed: 2026-09-26

### Decision

OAuth 제공자가 준 외부 아바타 URL은 로그인·계정 갱신 시 서버가 허용된 CDN에서 가져와 세대별 R2 객체 `avatars/<userId>/<generationUUID>`로 저장해요. 관리 URL은 API origin의 `/avatars/<userId>?v=<generationUUID>`이며, 현재 사용자 URL과 `avatar_object` registry가 일치하는 완료된 세대만 제공해요. 이미 관리 URL이거나 허용 목록 밖·검증 실패면 그대로 두어요.

### Rationale

브라우저 PDF 내보내기는 CORS 없는 외부 아바타 `fetch()`에 실패해요. API origin에서 제공하는 관리 아바타는 공개 조회에 `Access-Control-Allow-Origin: *`를 적용하므로, 웹 origin이 달라도 자격 증명 없이 UI·공개 CV·PDF가 같은 이미지를 읽을 수 있어요. 허용된 OAuth 이미지의 수집과 검증을 서버에 모아 임의 URL 프록시(SSRF) 계층을 두지 않아요. 세대별 객체와 현재 URL의 조건부 갱신은 동시 교체·삭제가 다른 요청의 이미지를 덮어쓰지 않도록 해요.

### Local Evidence

- `apps/server/src/avatar-ingest.ts`
- `apps/server/src/avatar-shared.ts`
- `apps/server/src/avatar-lifecycle.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/avatar.ts`
- `apps/server/src/cors.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
