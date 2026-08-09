# 보호 사용자명 기준

- Reviewed: 2026-08-10

### Sources

- [Interbrand Best Global Brands 2025](https://interbrand.com/best-global-brands/)

### Adopt

- 제품 라우트와 운영 이름을 보호하고 Interbrand Best Global Brands 2025에 포함된 브랜드의 정규화된 대표 이름을 일반 계정이 선점하지 못하게 해요.
- 서버는 소문자 ASCII 문자, 숫자, 하이픈과 밑줄만 허용해 혼합 문자, 전각 문자와 시각적 유사 유니코드를 거절해요.
- 웹의 즉시 피드백과 무관하게 서버 검증을 최종 경계로 둬요.

### Do Not Adopt

- 상표 소유권 판단이나 브랜드 계정 발급 절차를 자동화하지 않아요.
- 모든 회사명을 끝없이 수집하거나 비공개 목록을 사용하지 않아요.
- 유니코드 정규화만으로 혼합 스크립트 이름을 허용하지 않아요.

### Provenance

- 공개된 2025 순위를 유명 브랜드의 재현 가능한 기준으로 사용하고 공백, 구두점과 발음 부호를 제거한 대표 핸들만 코드에 기록했어요. 순위 포함은 Interbrand의 보증을 뜻하지 않아요.

### Local Evidence

- `packages/username/src/index.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/web/src/lib/forms/validators.ts`
