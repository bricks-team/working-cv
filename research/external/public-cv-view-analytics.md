# Public CV view analytics

- Reviewed: 2026-09-08

### Sources

- [Workers Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)
- [Workers Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Web Analytics limits](https://developers.cloudflare.com/web-analytics/limits/)
- [Cloudflare Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/)
- [developers.cloudflare.com cache control](https://developers.cloudflare.com/cache/concepts/cache-control/)
- [developer.mozilla.org Sec Purpose](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Purpose)
- [CJEU C-582/14 Breyer](https://curia.europa.eu/jcms/upload/docs/application/pdf/2016-10/cp160112en.pdf)
- [www.edpb.europa.eu edpb guidelines 202302 technical scope art 53 eprivacydirective v2 en 0.pdf](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- [www.cnil.fr cookies solutions pour les outils de mesure daudience](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience)
- [Plausible data policy](https://plausible.io/data-policy)
- [github.com salts.ex](https://github.com/plausible/analytics/blob/master/lib/plausible/session/salts.ex)
- [usefathom.com anonymization](https://usefathom.com/blog/anonymization)
- [ec.europa.eu wp216 en.pdf](https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2014/wp216_en.pdf)
- [developers.cloudflare.com verified bots](https://developers.cloudflare.com/bots/concepts/bot/verified-bots/)
- [HyperLogLog (Flajolet 2007)](https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf)
- [HyperLogLog in Practice (Heule 2013)](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/40671.pdf)

### Adopt

- D1 aggregates own displayed cumulative counts. Analytics Engine sampling and three-month retention make it unsuitable as that source.
- Update daily rows instead of retaining raw events. D1 documentation does not define a per-second write ceiling.
- Use a fresh 32-byte random salt per day for SHA-256 visitor hashes. Expire salts and hashes together.
- Do not derive daily salts from a persistent server secret, which would permit past-hash reconstruction.
- Include the owner ID to prevent correlation across CVs. Random salt rotation alone does not establish legal anonymity.
- Use separate hourly deduplication keys. Compute window visitors with count-distinct rather than summing hourly counts.
- Rotation means a returning visitor counts again across UTC days. Plausible has the same limitation.
- Do not store raw IPs or User-Agents. Unsalted IPv4 hashes are reversible over the small address space.
- Retain hashes only to detect repeat visits. Run deletion on a schedule. Do not make retention depend on traffic or make the first request clean up data.
- Exclude prefetch headers, bots, and the owner. Repeat visits still count as views.
- Combine public User-Agent detection with Cloudflare verified-bot signals. Do not depend on Enterprise-only bot scores.
- Missing bot metadata alone does not exclude a request. Honor Do Not Track and Global Privacy Control.
- Owners see aggregate counts only. Apply HTML no-transform to prevent automatic third-party analytics script injection.

### Do Not Adopt

- Do not use account-only Web Analytics or zone GraphQL Analytics for owner-facing counts.
- Do not add analytics cookies, localStorage, canvas fingerprints, complete referrers, or navigation histories.
- IP and User-Agent hashes still require tracking-law review.
- Do not add Durable Objects or HyperLogLog for traffic that bounded D1 aggregates can handle.

### Provenance

- Cloudflare sources establish binding limits and retention. Legal sources inform risk review and do not replace legal advice.
- The paid IAB/ABC bot list is not used. Public-domain isbot supplies User-Agent detection.
- See [data minimization](insights-data-minimization.md) for privacy and detailed-aggregation boundaries.

### Local Evidence

- `apps/server/src/cv-views.ts`
- `apps/server/src/cv-views.test.ts`
- `apps/server/src/db/schema.ts`
- `apps/web/src/lib/cv-view-beacon.ts`
- `apps/web/src/lib/security-headers.ts`
