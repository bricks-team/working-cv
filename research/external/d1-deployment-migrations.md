# D1 배포 마이그레이션

- Reviewed: 2026-09-26

### Sources

- [Cloudflare D1: Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/)
- [Cloudflare D1: Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare D1: Migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Cloudflare D1: Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)

### Adopt

- 서버 배포 전에 `wrangler d1 migrations apply --remote`로 미적용 마이그레이션을 먼저 반영해요.
- 배포된 데이터베이스가 현재 스키마로 이어질 수 있도록 적용 순서가 있는 마이그레이션을 보존해요. 기준선 교체는 원격 D1 전환을 명시적으로 진행할 때만 해요.
- 원격 D1에 기록된 마이그레이션이 저장소의 현재 기준선과 일치하는지 읽기 전용 검사로 확인한 뒤 적용해요.
- 마이그레이션 적용 후 애플리케이션이 소유하는 테이블, 인덱스, 트리거와 컬럼의 정확한 인벤토리를 검증해요.
- 원격 검증은 문서 5개 또는 이미지 100개 단위로 요청을 나눠 유료 D1의 Worker invocation당 1,000개 쿼리 한도를 지켜요. 같은 요청의 이미지 참조는 중복 검사하지 않으며 모든 페이지가 성공해야 배포할 수 있어요.
- 이미지 정리는 cron 호출당 25개로 제한하고 순서대로 처리해요. 참조 검사에서 현재 문서와 보관 이력을 모두 읽을 수 있으므로 계정별 이미지 한도가 실행당 쿼리와 메모리 한도를 대신하지 않아요.
- 배포 전 저장 문서와 이미지도 검증해요. 스키마와 행 수 검사는 문서의 내용 보존을 증명하지 않아요.
- Time Travel 복원은 운영 DB를 제자리에서 덮어써요. 북마크를 읽기 전용 과거 사본으로 취급하지 않고, 내용 대조에는 별도로 확보한 격리 백업을 사용해요.
- 로컬 D1과 원격 D1의 차이로 실패했던 SQL 형태는 정적 호환성 테스트로 차단해요.

### Do Not Adopt

- PR CI에서 프로덕션 D1을 변경하지 않아요.
- 바인딩 이름에 의존하거나 배포 이후에 수동으로 스키마를 맞추지 않아요.

### Provenance

- Cloudflare 공식 문서의 마이그레이션 순서와 비대화형 적용 계약만 채택해요. 저장소의 테이블과 컬럼 계약은 Drizzle 스키마와 통합 테스트가 소유해요.

### Local Evidence

- `apps/server/package.json`
- `apps/server/scripts/check-d1-migration-baseline.mjs`
- `apps/server/scripts/check-d1-schema-inventory.mjs`
- `apps/server/scripts/lib/d1-migrations.test.mjs`
- `apps/server/scripts/lib/d1-schema-inventory.mjs`
- `apps/server/scripts/verify-remote-data.ts`
- `apps/server/scripts/lib/data-verification-worker.test.ts`
- `apps/server/scripts/lib/data-verification-protocol.ts`
- `apps/server/src/cv-image-lifecycle.test.ts`
- `apps/server/src/media-write.test.ts`
