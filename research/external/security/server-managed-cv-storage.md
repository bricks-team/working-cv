# Server-managed CV storage

- Reviewed: 2026-08-16

## Sources

- [Cloudflare D1 Data security](https://developers.cloudflare.com/d1/reference/data-security/)
- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [Cloudflare Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [NIST SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [www.law.go.kr admRulInfoP.do](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000281400&chrClsCd=010201)

## Adopt

Owner-bound encryption permits recovery across browsers without making a login token a decryption key.

## Do Not Adopt

Server-managed encryption is not end-to-end encryption. It does not protect against a compromised Worker.

## Provenance

- NIST and OWASP inform authenticated encryption, nonce, and key-separation requirements.
- Cloudflare Web Crypto and Worker Secrets define implementation boundaries.
- An attacker who compromises both the account and execution environment can gain access to decrypted data. Limit privileges and protect accounts and operational access.

## Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/cv-document-crypto.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/types.ts`
- `packages/cv-document/src/index.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
- `apps/web/src/content/legals/privacy.2026-09-26.ko.md`
- `apps/web/src/routes/faq.tsx`
