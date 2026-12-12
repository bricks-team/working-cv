# Product telemetry

- Reviewed: 2026-08-09

## Sources

- [Cloudflare Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)
- [Cloudflare Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)
- [Cloudflare Analytics Engine getting started](https://developers.cloudflare.com/analytics/analytics-engine/get-started/)

## Adopt

Feature usage can be measured without collecting document contents or replaying sessions.

## Do Not Adopt

Raw event logs, session replay, DOM captures and input values are outside the collection scope.

## Provenance

- Use Analytics Engine binding and datapoint contracts only. No external analytics SDK or automatic collection code is copied.

## Local Evidence

- `apps/server/src/events.ts`
- `apps/web/src/lib/telemetry.ts`
