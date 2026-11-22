# Server-managed CV storage

- Reviewed: 2026-08-16

### Sources

- [Cloudflare D1 Data security](https://developers.cloudflare.com/d1/reference/data-security/)
- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare D1 Limits](https://developers.cloudflare.com/d1/platform/limits/)
- [Cloudflare Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [Cloudflare Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [NIST SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [www.law.go.kr admRulInfoP.do](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000281400&chrClsCd=010201)

### Adopt

- Store private documents in D1 cv_document as AES-256-GCM ciphertext keyed by authenticated owner ID.
- Use random 96-bit nonces and bind owner ID, document version, and key ID as additional authenticated data.
- Keep active and previous decryption keys in Worker Secrets, separate from D1.
- Enforce authentication, authorization, format versions, JSON validity, and size at server and database boundaries.
- Anonymous reads use only public_cv snapshots created through explicit publication.
- Retain D1 encryption at rest and TLS alongside application encryption.
- Record Time Travel bookmarks before operational migrations. Use the paid 30-day window for data-loss recovery only.
- Public explanations cover encryption, transport, authentication, and access restrictions without revealing key locations or internal configuration.
- Explain database-only breach protection and the limit against full-system compromise.

### Do Not Adopt

- Do not require browser-specific keys or use session or OAuth tokens as encryption keys.
- Do not expose private payloads through username or Explore queries.
- Do not call this end-to-end encryption that survives compromise of the Cloudflare account and running Worker.

### Provenance

- NIST and OWASP inform authenticated encryption, nonce, and key-separation requirements.
- Cloudflare Web Crypto and Worker Secrets define implementation boundaries.
- An attacker who compromises both the account and execution environment can gain access to decrypted data. Limit privileges and protect accounts and operational access.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/cv-document-crypto.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/types.ts`
- `packages/cv-document/src/index.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
- `apps/web/src/content/legals/privacy.2026-09-26.ko.md`
- `apps/web/src/routes/faq.tsx`
