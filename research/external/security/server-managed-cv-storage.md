# 서버 관리형 비공개 이력서 암호화

- Reviewed: 2026-08-16

### Sources

- [Cloudflare D1 Data security](https://developers.cloudflare.com/d1/reference/data-security/)
- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [Cloudflare Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [NIST SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [개인정보의 안전성 확보조치 기준](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000281400&chrClsCd=010201)

### Adopt

- 비공개 이력서 본문은 인증된 사용자 ID를 기본 키로 하는 D1 `cv_document`에 AES-256-GCM 암호문으로 저장해요.
- 96비트 무작위 nonce를 쓰고 사용자 ID, 문서 버전과 키 ID를 추가 인증 데이터로 묶어 암호문 교체와 변조를 거부해요.
- 키링은 D1과 분리된 Worker Secret에 저장하고 활성 키와 복호화에 필요한 이전 키를 명시해요.
- 애플리케이션은 사용자별 인증과 인가를 확인하고, 문서 버전과 JSON 유효성 및 크기 제한을 서버와 데이터베이스에서 검증해요.
- 공개 이력서는 명시적인 공개 동작으로 생성한 `public_cv` 스냅샷만 익명 요청에 제공해요.
- 애플리케이션 암호화와 별도로 D1이 자동 적용하는 저장 데이터 암호화와 TLS 전송 암호화를 사용해요.
- 운영 마이그레이션 전에 Time Travel 북마크를 기록하고 유료 플랜의 30일 복구 기간 동안 데이터 손실 대응에만 사용해요.
- 공개 안내에는 암호화 저장, 전송 보호, 인증과 접근 제한을 설명하되 키 저장 위치와 내부 구성은 공개하지 않아요. 데이터베이스 단독 유출에 대한 보호 효과와 전체 시스템 침해까지 막는 종단간 암호화가 아니라는 한계를 함께 알려요.

### Do Not Adopt

- 브라우저별 키 상태를 이력서 접근의 전제 조건으로 사용하지 않아요.
- 로그인 세션 토큰이나 OAuth 토큰을 이력서 암호화 키로 사용하지 않아요.
- 비공개 이력서 본문을 공개 사용자명 조회나 둘러보기 쿼리에 포함하지 않아요.
- 애플리케이션 암호화를 Cloudflare 계정이나 실행 중인 Worker 전체가 침해되어도 해독할 수 없는 종단간 암호화로 설명하지 않아요.

### Provenance

- NIST와 OWASP의 인증 암호화, nonce와 키 분리 지침을 문서 암호화 계약에 적용했어요. Cloudflare의 Web Crypto와 Worker Secret을 구현 경계로 사용하며, Cloudflare 계정과 실행 코드가 함께 침해되면 복호화될 수 있으므로 최소 권한, 계정 보호와 운영 접근 통제를 별도로 유지해야 해요.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/cv-document-crypto.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/types.ts`
- `packages/cv-document/src/index.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
- `apps/web/src/content/legals/privacy.2026-09-26.ko.md`
- `apps/web/src/routes/faq.tsx`
