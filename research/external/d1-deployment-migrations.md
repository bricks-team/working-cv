# D1 배포 마이그레이션

- Reviewed: 2026-08-16

### Sources

- [Cloudflare D1: Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/)
- [Cloudflare D1: Migrations](https://developers.cloudflare.com/d1/reference/migrations/)

### Adopt

- 서버 배포 전에 `wrangler d1 migrations apply --remote`로 미적용 마이그레이션을 먼저 반영해요.
- 배포된 데이터베이스가 현재 스키마로 이어질 수 있도록 적용 순서가 있는 마이그레이션을 보존해요. 기준선 교체는 원격 D1 전환을 명시적으로 진행할 때만 해요.
- 원격 D1에 기록된 마이그레이션이 저장소의 현재 기준선과 일치하는지 읽기 전용 검사로 확인한 뒤 적용해요.
- 마이그레이션 적용 후 애플리케이션이 소유하는 테이블, 인덱스, 트리거와 컬럼의 정확한 인벤토리를 검증해요.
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
