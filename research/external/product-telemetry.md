# Product telemetry

- Reviewed: 2026-08-09

### Sources

- [Cloudflare Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)
- [Cloudflare Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)
- [Cloudflare Analytics Engine getting started](https://developers.cloudflare.com/analytics/analytics-engine/get-started/)

### Adopt

- Store shown, clicked, and mutated events in Analytics Engine with fixed column ordering.
- Collect event name, route, and locale only. Exclude identifiers, IPs, input values, and free text.
- Send at most 20 browser events per batch. If analytics fails, let the product operation continue.
- Do not send events when Do Not Track or Global Privacy Control is enabled.
- Capture exposure and clicks through data attributes. Record mutations explicitly after successful storage.

### Do Not Adopt

- Do not keep raw event logs in D1 or collect session replay, DOM captures, or input values.
- Keep provider SDKs and transmission failures separate from product logic.

### Provenance

- Use Analytics Engine binding and datapoint contracts only. No external analytics SDK or automatic collection code is copied.

### Local Evidence

- `apps/server/src/events.ts`
- `apps/server/src/events.test.ts`
- `apps/web/src/lib/telemetry.ts`
