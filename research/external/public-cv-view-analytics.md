# Public CV view analytics

- Reviewed: 2026-09-08

## Sources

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

## Adopt

Sampled analytics cannot provide exact owner-facing totals. Daily salts limit cross-day linkage.

## Do Not Adopt

IP and User-Agent hashes still require legal review. The design excludes tracking cookies, browser fingerprints and navigation histories.

## Provenance

- Cloudflare sources establish binding limits and retention. Legal sources inform risk review and do not replace legal advice.
- The paid IAB/ABC bot list is not used. Public-domain isbot supplies User-Agent detection.
- See [data minimization](insights-data-minimization.md) for privacy and detailed-aggregation boundaries.

## Local Evidence

- `apps/server/src/cv-views.ts`
- `apps/server/src/db/schema.ts`
- `apps/web/src/lib/cv-view-beacon.ts`
- `apps/web/src/lib/security-headers.ts`
