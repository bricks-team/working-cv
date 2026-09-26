# D1 운영 문서 쿼리

- Reviewed: 2026-09-26

### Sources

- [Cloudflare D1 Query API](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/)
- [Wrangler 인증 명령](https://developers.cloudflare.com/workers/wrangler/commands/general/)
- [Wrangler 임시 원격 개발](https://developers.cloudflare.com/workers/local-development/#wrangler-dev-remote-legacy)
- [Wrangler 4.120.0 원격 실행 Secret 상속](https://github.com/cloudflare/workers-sdk/blob/wrangler%404.120.0/packages/wrangler/src/dev/remote.ts#L206)

### Adopt

- 원격 문서 변환과 키 회전은 D1 Query API에 SQL과 매개변수를 분리해 전달하고 실제 반환 행으로 비교 후 갱신 성공을 판단해요.
- 현재 Wrangler 인증을 자식 프로세스 내부에서 읽고, 인증 정보 출력과 디스크 로그를 차단해요. 대상 데이터베이스는 저장소 설정에서 확인하고 계정이 여러 개이면 명시적인 계정 선택을 요구해요.
- 이전 암호문과 버전을 갱신 조건에 포함해 실행 중 바뀐 문서를 덮어쓰지 않아요. 문서와 토큰은 진단 출력에 포함하지 않아요.
- 운영 키가 Worker Secret에만 있으면 기존 Secret을 상속하는 임시 원격 개발 세션 안에서 변환해요. 별도 요청 토큰과 코드의 짧은 절대 만료로 실행을 제한하고 프로덕션 버전과 라우트는 유지해요.

### Do Not Adopt

- 원격 SQL 파일 가져오기의 실행 통계를 SELECT 또는 RETURNING 결과로 취급하지 않아요.
- 문서 본문을 프로세스 명령행이나 원격 쿼리의 SQL 리터럴에 넣지 않아요. 로컬 Wrangler 실행에는 접근이 제한된 임시 SQL 파일을 사용해요. 런타임 요청은 기존 D1 바인딩을 유지하고 운영 스크립트에만 REST 경계를 적용해요.

### Provenance

- 공식 API의 요청·응답 계약과 인증 명령 설명을 근거로 사용해요. 외부 구현 코드는 복사하지 않아요. 인증 명령의 로그 동작은 설치된 Wrangler 버전과 회귀 테스트를 함께 확인해요.

### Local Evidence

- `apps/server/scripts/lib/remote-d1-query.ts`
- `apps/server/scripts/lib/remote-d1-query.test.ts`
- `apps/server/scripts/migrate-stored-cv-contract.ts`
- `apps/server/scripts/encrypt-private-cv-documents.ts`
- `apps/server/scripts/lib/rotate-cv-documents.test.ts`
- `apps/server/scripts/migrate-cv-with-worker-secrets.ts`
- `apps/server/scripts/lib/cv-contract-migration-worker.test.ts`
