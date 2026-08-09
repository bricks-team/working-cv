# 제품 텔레메트리

- Reviewed: 2026-08-09

### Sources

- [Cloudflare Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)
- [Cloudflare Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)
- [Cloudflare Analytics Engine getting started](https://developers.cloudflare.com/analytics/analytics-engine/get-started/)

### Adopt

- `shown`, `clicked`, `mutated` 제품 이벤트를 Analytics Engine에 고정된 열 순서로 저장해요.
- 이벤트 이름, 경로와 locale만 수집하고 사용자 식별자, IP, 입력값과 자유 텍스트는 수집하지 않아요.
- 브라우저 이벤트는 짧게 모아 최대 20개씩 전송하고 분석 실패가 제품 동작을 막지 않게 해요.
- `Do Not Track`과 Global Privacy Control이 켜진 브라우저에서는 이벤트를 전송하지 않아요.
- 노출과 클릭은 선언형 data attribute로 수집하고, mutation은 저장 성공 시점에 명시적으로 기록해요.

### Do Not Adopt

- D1에 원시 이벤트 로그를 저장하지 않아요.
- 세션 재생, 자동 DOM 캡처와 입력값 수집을 사용하지 않아요.
- 제공자 SDK나 이벤트 전송 실패를 제품 로직에 결합하지 않아요.

### Provenance

- Analytics Engine의 binding과 datapoint 계약만 사용해요. 외부 분석 SDK나 자동 수집 코드를 복사하지 않아요.

### Local Evidence

- `apps/server/src/events.ts`
- `apps/server/src/events.test.ts`
- `apps/web/src/lib/telemetry.ts`
