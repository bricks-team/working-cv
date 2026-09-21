# API 요청 방어

- Reviewed: 2026-09-22

### Sources

- [Cloudflare Workers Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Cloudflare WAF Rate Limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Cloudflare Free Managed Ruleset](https://developers.cloudflare.com/waf/get-started/)
- [GraphQL Yoga CORS](https://the-guild.dev/graphql/yoga-server/docs/features/cors)
- [GraphQL Yoga CSRF Prevention](https://the-guild.dev/graphql/yoga-server/docs/features/csrf-prevention)
- [GraphQL Yoga Introspection](https://the-guild.dev/graphql/yoga-server/docs/features/introspection)

### Adopt

- GraphQL의 CORS 헤더는 애플리케이션 허용 목록에서만 결정하고 Yoga의 별도 CORS 처리는 꺼요. 공개 이미지의 자격 증명 없는 와일드카드 정책은 별도로 유지해요.
- JSON 미디어 타입을 정확하게 판별하고 운영 스키마 조회를 차단해요. 스키마 비공개는 사용자 권한 검사를 대체하지 않아요.
- Worker 진입점에서 Cloudflare가 제공한 클라이언트 IP로 요청을 제한해요. 인증·OAuth와 방문 통계는 별도 제한을 추가하고, 제한 바인딩 장애 시 요청을 거부해요.
- Workers 요청 제한은 데이터센터별로 적용되는 근사 제한이에요. 전 세계의 정확한 사용량·과금 한도로 해석하지 않으며 분산 공격 대응에는 WAF와 운영 모니터링을 함께 사용해요.
- Cloudflare 무료 플랜의 엣지 요청 제한은 IP별 10초당 40회, 차단 시간 10초로 설정해요. `/api/`, `/oauth/`, `/mcp` 경로에 적용하며 플랜의 필드 제한 때문에 호스트 조건은 사용하지 않아요. Worker의 분 단위 제한과 함께 동작해요.
- `api.working.cv`의 GraphQL은 POST와 OPTIONS만 WAF에서 통과시키고 개발 로그인 및 사용하지 않는 GraphQL 도구 경로는 차단해요. API 클라이언트가 HTML 인증 화면을 처리하지 않도록 차단 동작을 사용해요.
- 영역의 Always Use HTTPS를 활성화해요. 기본 Free Managed Ruleset과 자동 DDoS 방어는 Cloudflare가 제공하며 사용자 정의 규칙으로 건너뛰지 않아요.
- 본문은 읽는 도중 바이트 수를 제한하고 GraphQL은 파싱량과 fragment 확장 후 비용을 제한해요.

### Do Not Adopt

- CORS, Origin 또는 User-Agent 검사만으로 자동화 공격을 방어한다고 가정하지 않아요.
- 프로세스 메모리나 D1 쓰기 기반 카운터를 전체 Worker 인스턴스의 요청 제한 수단으로 사용하지 않아요.

### Provenance

- 검토일의 공식 공개 문서에서 설정 계약과 제한 사항을 확인했어요. 문서의 예제 구현이나 에셋은 복사하지 않았어요.

### Local Evidence

- `apps/server/src/request-security.ts`
- `apps/server/src/request-security.test.ts`
- `apps/server/src/request-body.ts`
- `apps/server/src/graphql/request-limits.ts`
- `apps/server/src/graphql/handler.ts`
- `apps/server/src/cors.ts`
- `apps/server/wrangler.jsonc`
