# Insights data minimization

- Reviewed: 2026-09-21

### Sources

- [law.go.kr lsLinkCommonInfo.do](https://law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1020398625)
- [law.go.kr lsLinkCommonInfo.do](https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1020398611)
- [Cloudflare DPA](https://www.cloudflare.com/cloudflare-customer-dpa/)
- [www.edpb.europa.eu edpb guidelines 202302 technical scope art 53 eprivacydirective v2 en 0.pdf](https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)
- [www.edpb.europa.eu edpb guidelines 3 2018 territorial scope after public consultation en 1.pdf](https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_3_2018_territorial_scope_after_public_consultation_en_1.pdf)
- [www.law.go.kr lsLinkCommonInfo.do](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029335669)
- [www.cnil.fr cookies solutions pour les outils de mesure daudience](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience)
- [ico.org.uk visitors to our website](https://ico.org.uk/global/privacy-notice/visitors-to-our-website/)
- [developer.mozilla.org Referrer policy](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/Referrer_policy)
- [MDN document.referrer](https://developer.mozilla.org/en-US/docs/Web/API/Document/referrer)
- [Cloudflare D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/)

### Adopt

- Do not expose raw headers, visitor accounts, IPs, User-Agents, or individual events to owners.
- Referrer, device, and browser categories are independent view aggregates without visitor-hash links.
- The beacon's `Referer` identifies the CV page, not the external source. Send only the original `document.referrer` origin. Distinguish internal navigation.
- Retain only registrable domains on the server. Discard personal subdomains and private-suffix tenants. Classify IPs and local hosts as other.
- Missing referrers mean direct or unknown. Blockers, disabled scripts, privacy signals, and spoofed agents prevent exact person counts or audit use.
- Hourly windows include 24 buckets through the current hour. Daily ranges use UTC dates and server asOf anchors.
- Daily salt rotation means multi-day visitor totals are not unique people.
- Use atomic D1 batches for view counts, deduplication, and category aggregates.
- Legitimate interest is a candidate legal basis, subject to operator review of purpose, necessity, and rights balancing.
- Do not describe all visitor analytics as contract performance. A local policy edit does not establish legality or publication approval.
- At 03:00 UTC, delete hashes and salts before the two-day cutoff, hourly data before three days, and daily categories after 365 days.
- Do not promise deletion exactly 48 or 72 hours after collection.

### Do Not Adopt

- Do not store complete headers, referrer URLs, arbitrary UTM strings, precise locations, browser versions, or extra fingerprints.
- Hashing and cookie avoidance do not establish anonymization or consent exemption. French CNIL conditions do not automatically apply elsewhere.
- Do not associate events with accounts, real names, or cross-site identifiers.
- New production collection and remote database changes require user authorization. Verify production cron, actual collection, and log retention separately.

### Provenance

- Official sources establish technical and legal-review boundaries without copied code or assets.
- This note does not replace legal advice or regulatory approval.

### Legal Basis and Release Conditions

This assessment focuses on Korean law using source and public primary materials.
It is not an attorney opinion based on actual contracts, processing countries, or operational logs.
Merge does not establish lawful production collection.

| Topic                    | Assessment                                                                                                                                                                            | Required review                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Personal data            | Short-lived hashes still distinguish visitors after processing IP and User-Agent. Sparse counts and outside knowledge can permit inference.                                           | Assume personal-data obligations. Statistical purpose does not establish anonymity or blanket exemption.                                               |
| Purpose                  | Owners can reasonably inspect public CV reach. Hiring assessment, identity tracking, and advertising profiles are outside that purpose.                                               | Reassess the legal basis before expanding purpose.                                                                                                     |
| Necessity                | Category aggregates do not require retained raw headers or IPs. Short-lived hashes distinguish reach from repeat visits.                                                              | Compare alternatives without assuming exact visitors are necessary. Removing visitor estimates can remove hashes. Reassess 365-day category retention. |
| Balancing                | Short identification periods, owner isolation, aggregate output, and DNT/GPC reduce risk. Nonmember expectations and sparse-visit inference remain unresolved.                        | Do not claim clear superiority under Article 15(1)(6). Record operator reasoning or require optional consent or reduced collection.                    |
| International transfer   | Domestic collection and Article 28-8 transfer bases are separate. A member contract does not authorize optional nonmember analytics transfer.                                         | Establish applicable consent or another statutory transfer basis. A DPA or EU SCC alone does not establish Korean compliance.                          |
| Processors and countries | Cloudflare assigns collection-lawfulness responsibility to customers and describes subprocessors. APAC is not a country. Database placement does not cover every processing location. | Verify actual contracts, subprocessors, transfer countries, logs, backups, and access. Assess Global PRP recognition and service scope separately.     |
| Overseas visitors        | EDPB guidance includes terminal access and IP tracking beyond cookies. GDPR targeting and behavior monitoring need separate analysis.                                                 | Korean targeting or translations alone do not establish applicability. Verify regional consent or exemption rules; CNIL is not a global exemption.     |
| Notice and rights        | Policy agreement does not replace optional visitor analytics consent. Nonmembers also need contact and rights channels.                                                               | Keep notice accessible without restricting CV access after refusal. Verify cleanup failures, backup restoration, and residual logs.                    |

Do not approve consent-free production collection while transfer grounds and balancing remain unproven.
If optional consent is selected, explain purpose, fields, retention, refusal effects, transfer countries, recipients, and methods before collection.
Do not send analytics requests before consent. Implement withdrawal and consent evidence.
Policy links, continued browsing, and owner consent do not substitute for visitor consent.
Before publication, align policy notice and effective dates with the actual schedule and existing advance-notice commitment.

### Local Evidence

- `apps/server/src/cv-views.ts`
- `apps/server/src/cv-view-dimensions.ts`
- `apps/server/src/cv-views-storage.test.ts`
- `apps/web/src/lib/cv-view-beacon.ts`
- `apps/web/src/routes/_workspace.insights.lazy.tsx`
- `apps/web/src/content/legals/privacy.2026-09-26.ko.md`
