# Client-Side CV Encryption

- Reviewed: 2026-08-02

### Sources

- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [NIST SP 800-38D: Galois/Counter Mode](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [MDN `SubtleCrypto`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)

OWASP continues to recommend authenticated modes such as GCM, independent data-encryption and key-encryption keys, secure random generation, and key rotation. NIST defines GCM as authenticated encryption with associated data. The current Web Crypto API exposes AES-GCM encryption and decryption in supported browsers.

### Adopt

- Encrypt the private CV document in the browser with AES-256-GCM and a randomly generated document key.
- Generate a fresh 96-bit nonce for every encryption and authenticate owner and schema metadata as additional data.
- Keep algorithm and schema versions in the envelope so incompatible or migrated data is rejected explicitly.
- Store deliberate public snapshots separately from the private encrypted document.
- Wrap recovery keys separately from document ciphertext and bind the recovery envelope to the authenticated user.

### Do Not Adopt

- Do not design a custom cipher, reuse an AES-GCM nonce with the same key, or omit authenticated metadata.
- Do not store private CV plaintext or plaintext document keys in the database.
- Do not treat a public snapshot as part of the private encrypted envelope.
- Do not claim that configured server-side recovery is zero-knowledge; the deployment recovery key can unwrap a stored recovery envelope.

### Provenance

The standards and documentation inform algorithm selection and envelope boundaries only. No external cryptographic source code is copied. The implementation uses the platform Web Crypto API and repository-owned envelope formats.

### Local Evidence

- `apps/web/src/lib/crypto/cv-document.ts`
- `apps/web/src/lib/crypto/cv-document.test.ts`
- `apps/server/src/crypto/account-recovery.ts`
- `apps/server/src/crypto/__tests__/account-recovery.test.ts`
- `apps/server/src/graphql/__tests__/encrypted-document.test.ts`
- `apps/server/src/db/schema.ts`
