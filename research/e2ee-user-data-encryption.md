# End-to-End Encrypted User Data

### Sources

- OWASP Cryptographic Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- NIST SP 800-38D, GCM: https://www.nist.gov/publications/recommendation-block-cipher-modes-operation-galoiscounter-mode-gcm
- MDN SubtleCrypto `deriveKey`: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
- Signal Secure Backups: https://support.signal.org/hc/en-us/articles/9708267671322-Signal-Secure-Backups
- Telegram FAQ: https://telegram.org/faq?setln=uz

- Reviewed: 2026-08-01

## Evidence

- OWASP recommends authenticated encryption modes such as GCM, separation of data-encryption and key-encryption keys, and key versioning.
- OWASP recommends Argon2id for password-derived protection and does not treat passwords as reversible encrypted data.
- NIST specifies GCM as authenticated encryption with associated data.
- Web Crypto provides AES-GCM, PBKDF2, HKDF, and X25519 primitives; browser-native APIs do not provide Argon2id.
- Signal demonstrates encrypted cloud backup protected by a recovery key that the service cannot use to decrypt.
- Telegram documents the trade-off between multi-device cloud chats and device-specific Secret Chats.

### Adopt

Adopt AES-256-GCM for browser document encryption, a random per-document DEK, envelope wrapping, explicit authenticated metadata, versioned envelopes, and a user-held recovery secret. Use a vetted Argon2id implementation for password-derived wrapping. Keep public snapshots separate from the private document.

### Do Not Adopt

- Custom cryptographic protocols.
- Server-held recovery keys for private documents.
- Telegram-style server-readable cloud storage for private CV content.
- Password encryption as a substitute for password hashing.
- Search indexes over private plaintext.

### Local Evidence

- Contract: `specs/server/e2ee-user-data.md`
- Cryptographic implementation: `apps/web/src/lib/crypto/`
- Private document persistence: `apps/server/src/db/`
- Public projection: `apps/server/src/graphql/`

### Provenance

The external sources inform algorithm and product behavior decisions only. No external source code, branding, API, or token names are copied.
