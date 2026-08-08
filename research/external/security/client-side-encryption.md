# 브라우저 CV 암호화

- Reviewed: 2026-08-02

### Sources

- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [NIST SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final)
- [MDN `SubtleCrypto`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)

### Adopt

- private CV document는 browser에서 임의로 생성한 key와 AES-256-GCM으로 암호화해요.
- 매번 새로운 96-bit nonce를 생성하고 owner와 schema metadata를 additional data로 인증해요.
- 지원하지 않는 envelope를 명시적으로 거절할 수 있도록 algorithm과 schema version을 저장해요.
- 사용자가 공개한 snapshot은 private ciphertext와 분리해요.
- recovery key wrapper는 document ciphertext와 분리하고 인증된 사용자에게 묶어요.

### Do Not Adopt

- custom cipher, 같은 key에서 nonce 재사용과 인증되지 않은 metadata를 허용하지 않아요.
- private plaintext나 plaintext document key를 database에 저장하지 않아요.
- server-side recovery를 zero-knowledge라고 표현하지 않아요.

### Provenance

- 표준은 algorithm과 envelope 경계에만 사용해요. 외부 암호화 코드를 복사하지 않고 platform Web Crypto API를 사용해요.

### Local Evidence

- `apps/web/src/lib/crypto/cv-document.ts`
- `apps/web/src/lib/crypto/cv-document.test.ts`
- `apps/server/src/crypto/account-recovery.ts`
- `apps/server/src/graphql/__tests__/encrypted-document.test.ts`
- `apps/server/src/db/schema.ts`
