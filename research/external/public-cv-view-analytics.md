# 공개 이력서 조회수 집계

- Reviewed: 2026-09-08

### Sources

- [Workers Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)
- [Workers Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Web Analytics limits](https://developers.cloudflare.com/web-analytics/limits/)
- [Cloudflare Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/)
- [Cloudflare Cache-Control 처리](https://developers.cloudflare.com/cache/concepts/cache-control/)
- [Sec-Purpose 헤더](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Purpose)
- [CJEU C-582/14 Breyer](https://curia.europa.eu/jcms/upload/docs/application/pdf/2016-10/cp160112en.pdf)
- [EDPB Guidelines 2/2023, ePrivacy 제5조 3항의 기술적 범위](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- [CNIL 오디언스 측정 도구의 동의 면제 기준](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience)
- [Plausible data policy](https://plausible.io/data-policy)
- [Plausible salt 회전 구현](https://github.com/plausible/analytics/blob/master/lib/plausible/session/salts.ex)
- [Fathom Analytics 익명 방문자 식별](https://usefathom.com/blog/anonymization)
- [WP29 Opinion 05/2014 익명화 기법](https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2014/wp216_en.pdf)
- [Cloudflare verified bot 필드](https://developers.cloudflare.com/bots/concepts/bot/verified-bots/)
- [HyperLogLog (Flajolet 2007)](https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf)
- [HyperLogLog in Practice (Heule 2013)](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/40671.pdf)

### Adopt

- 조회수의 원본은 D1 집계 표에 둬요. Analytics Engine은 보존 기간이 3개월이고 고트래픽에서 샘플링되므로 사용자에게 보여줄 누적 조회수의 원본으로 쓰지 않아요.
- 하루 단위 집계 행을 갱신해서 요청마다 원시 이벤트를 쌓지 않아요. D1 공식 한도 문서는 초당 쓰기 상한을 정의하지 않고, 집계 갱신은 조회수에 비례하지 않는 행 수만 만들어요.
- 방문자 식별자는 매일 바뀌는 salt로 만든 SHA-256 해시만 저장해요. salt는 하루에 한 번 32바이트 난수로 만들어 D1에 저장하고 해시와 같은 주기로 지워요. 서버 비밀에서 유도하면 비밀을 가진 쪽이 지난 날짜의 해시를 언제든 다시 만들 수 있어요. 난수 회전만으로 법적 익명화가 확정되는 것은 아니에요. Plausible과 Fathom도 난수 salt를 회전하고 삭제해요.
- 해시 입력에 이력서 소유자 ID를 넣어 사이트 단위로 범위를 제한해요. Plausible의 도메인, Fathom의 사이트 ID와 같은 역할이에요.
- 시간대별 집계는 시간 단위 중복 제거 키를 따로 둬요. 일자별 키로 시간대 행을 올리면 그 값이 "그날 처음 방문한 시각"이 되어 24시간 창에서 어긋나요.
- 창 전체의 방문자 수는 시간대별 수치를 더하지 않고 중복 제거 키를 `count(distinct)`로 세요. 합집합의 원소 수는 부분집합 원소 수의 합과 다르기 때문이에요. 다만 salt가 매일 바뀌므로 하루 경계를 넘는 재방문은 하루에 한 번씩 세요. Plausible도 같은 한계를 가져요.
- 원시 IP와 User-Agent는 저장하지 않아요. 해시하지 않은 IP는 물론이고 salt 없는 IP 해시도 IPv4 공간이 2^32라 사실상 되돌릴 수 있으므로 salt를 반드시 섞어요.
- 방문자 해시 행은 중복 제거에 필요한 기간만 남기고 지나면 지워요. 집계 행만 계속 보존해요.
- 삭제는 Cron Trigger가 하루 한 번 실행해요. 조회 요청이 삭제를 겸하면 트래픽이 없는 동안 처리방침에 적은 보존 기간을 지키지 못하고, 첫 방문 요청에만 삭제 부하가 몰려요.
- 조회수에서 제외하는 신호를 명시해요. `Sec-Purpose`와 `Purpose` 헤더의 prefetch, 봇 User-Agent, 이력서 소유자 본인이에요. 재방문은 조회수에 포함하고 방문자 추정치만 날짜별로 중복 제거해요.
- 봇 판별은 User-Agent 목록과 Cloudflare가 검증한 봇 표시(`verifiedBotCategory`, `botManagement.verifiedBot`)를 함께 봐요. 점수(`botManagement.score`)는 Enterprise 요금제에서만 채워지므로 의존하지 않고, 표시가 없으면 제외하지 않는 방향으로 동작해요.
- Do Not Track과 Global Privacy Control이 켜진 브라우저는 집계하지 않아요. 기존 제품 텔레메트리와 같은 기준을 유지해요.
- 소유자에게 보여주는 값은 집계된 수치뿐이에요. 개별 방문자를 지목할 수 있는 값은 노출하지 않아요.
- HTML 응답에는 `Cache-Control: no-transform`을 적용해 Cloudflare가 Web Analytics 스크립트를 자동 삽입하지 못하게 해요. 브라우저에서 실행하는 제3자 분석 스크립트는 사용하지 않아요.

### Do Not Adopt

- Cloudflare Web Analytics는 채택하지 않아요. 계정 소유자 대시보드에서만 조회할 수 있어서 이력서 소유자별 수치를 제품 화면에 노출할 수 없어요.
- zone 단위 GraphQL Analytics API는 채택하지 않아요. 상위 요금제를 요구하고 보존 기간이 짧아요.
- 분석용 쿠키, localStorage와 canvas 같은 추가 브라우저 지문 API를 사용하지 않아요. IP·User-Agent 기반 해시도 추적 기술 관련 법률 검토 대상이에요.
- 방문자의 IP, User-Agent, 전체 referrer URL과 화면 이동 경로를 저장하지 않아요.
- 조회수 때문에 Durable Object를 도입하지 않아요. 이 규모에서 D1 집계로 충분해요.
- HyperLogLog 같은 근사 카디널리티 스케치는 쓰지 않아요. D1과 SQLite에 기본 구현이 없어 Durable Object가 필요하고, 이력서 트래픽 규모에서는 정확한 집계가 더 싸고 오차도 없어요.

### Provenance

- Cloudflare 문서는 저장소가 쓰는 바인딩의 한도와 보존 기간을 판단하는 근거로만 사용해요. 법령과 감독기구 자료는 기본값과 고지 문구를 정하는 위험 기준이고 개별 사안의 법률 자문을 대신하지 않아요.
- IAB/ABC International Spiders and Bots List는 유료 구독이라 사용하지 않아요. 봇 User-Agent 판별은 public domain인 `isbot`의 목록을 사용해요.

개인정보 판단과 상세 집계의 현재 경계는 [인사이트 데이터 최소화](insights-data-minimization.md)를 함께 확인해요.

### Local Evidence

- `apps/server/src/cv-views.ts`
- `apps/server/src/cv-views.test.ts`
- `apps/server/src/db/schema.ts`
- `apps/web/src/lib/cv-view-beacon.ts`
- `apps/web/src/lib/security-headers.ts`
