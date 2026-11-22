# Public CV discovery privacy

- Reviewed: 2026-08-10

## Sources

- [www.law.go.kr lsLinkCommonInfo.do](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029335387)
- [law.go.kr lsLinkCommonInfo.do](https://law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1029335219)
- [law.go.kr lsLinkCommonInfo.do](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lspttninfSeq=143411)

## Adopt

- Separate public URL access from Explore listing consent. Keep listing disabled by default.
- Beside the switch, list the fields, explain who can see them, and explain how to withdraw consent.
- Listing queries return only username, display name, headline, location, and avatar.
- Legal policies describe listing scope and withdrawal.
- Use 128 random bits for an unlisted share token. Do not derive the token from the username or expose it in the public payload.

## Do Not Adopt

- Do not automatically list existing public CVs or interpret a public URL as directory consent.
- Do not send full public document payloads to listing screens.

## Provenance

- Korean official legislation informs product defaults and explanatory text as a risk criterion.
- This note does not replace case-specific legal advice.

## Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/graphql/data.ts`
- `apps/web/src/routes/explore.tsx`
- `apps/web/src/content/legals/privacy.2026-09-26.ko.md`
