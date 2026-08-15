# 서버 관리형 이력서 저장

- Reviewed: 2026-08-16

### Sources

- [Cloudflare D1 Data security](https://developers.cloudflare.com/d1/reference/data-security/)
- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)

### Adopt

- 비공개 이력서 본문은 인증된 사용자 ID를 기본 키로 하는 D1 `cv_document`에 JSON으로 저장해요.
- 애플리케이션은 사용자별 인증과 인가를 확인하고, 문서 버전과 JSON 유효성 및 크기 제한을 서버와 데이터베이스에서 검증해요.
- 공개 이력서는 명시적인 공개 동작으로 생성한 `public_cv` 스냅샷만 익명 요청에 제공해요.
- D1이 자동 적용하는 저장 데이터 암호화와 TLS 전송 암호화를 사용해요.
- 운영 마이그레이션 전에 Time Travel 북마크를 기록하고 유료 플랜의 30일 복구 기간 동안 데이터 손실 대응에만 사용해요.

### Do Not Adopt

- 브라우저별 키 상태를 이력서 접근의 전제 조건으로 사용하지 않아요.
- 비공개 이력서 본문을 공개 사용자명 조회나 둘러보기 쿼리에 포함하지 않아요.
- Cloudflare의 저장 암호화를 운영 권한을 가진 주체도 해독할 수 없는 종단간 암호화로 설명하지 않아요.

### Provenance

- Cloudflare의 현재 D1 보안과 복구 계약을 저장 방식, 처리방침 문구와 운영 복구 경계의 근거로 사용했어요. 저장 암호화와 Time Travel은 Cloudflare가 관리하므로 최소 권한, 계정 보호와 운영 접근 통제를 별도로 유지해야 해요.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/types.ts`
- `apps/web/src/lib/cv-document.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
