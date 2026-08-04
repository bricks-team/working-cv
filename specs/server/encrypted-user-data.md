# Encrypted User Data

## Target

Store private CV content as a browser-encrypted document, support authenticated account recovery,
and publish readable content only through an explicit snapshot.

## Evidence

- Browser encryption: [`apps/web/src/lib/crypto/cv-document.ts`](../../apps/web/src/lib/crypto/cv-document.ts).
- Browser key storage: [`apps/web/src/lib/crypto/document-key-store.ts`](../../apps/web/src/lib/crypto/document-key-store.ts).
- Recovery wrapping: [`apps/server/src/crypto/account-recovery.ts`](../../apps/server/src/crypto/account-recovery.ts).
- GraphQL mutations: [`apps/server/src/graphql/mutations.ts`](../../apps/server/src/graphql/mutations.ts).
- D1 tables: [`apps/server/src/db/schema.ts`](../../apps/server/src/db/schema.ts).

## Private Document Contract

- The browser owns the CV document model and encrypts it with a generated 256-bit AES-GCM document
  key. Every write uses a fresh 12-byte nonce.
- The authenticated metadata binds ciphertext to owner ID, document schema version 1, and envelope
  version 1.
- The private GraphQL API accepts and returns only algorithm, ciphertext, nonce, schema version, and
  envelope version. It does not accept readable profile, position, or project fields.
- The browser stores an exported base64 document key in IndexedDB under the authenticated user ID.
- The server returns a private envelope only to its authenticated owner.

## Account Recovery Contract

- When `ACCOUNT_RECOVERY_KEK` is configured, document initialization may pass the exported document
  key to `saveEncryptedDocument` so the API wraps recovery in the same request. The dashboard also
  exports the document key and calls `enableAccountRecovery` after creating a document when needed,
  and backfills that wrapper when an existing local key unlocks a document that is missing recovery.
- `viewer.accountRecovery.available` reports whether `ACCOUNT_RECOVERY_KEK` is configured.
  `viewer.accountRecovery.enabled` reports whether a recovery wrapper already exists for the user.
- The API validates a base64-encoded 256-bit document key, wraps it with AES-256-GCM under
  `ACCOUNT_RECOVERY_KEK`, authenticates the wrapper with user ID and version 1, and stores the
  ciphertext, nonce, algorithm, and version in `account_recovery_key`.
- When IndexedDB has no usable key, the signed-in dashboard calls `recoverAccountKey`. The API
  unwraps the stored document key with `ACCOUNT_RECOVERY_KEK`, returns it to that authenticated
  client, and the browser stores it in IndexedDB before decrypting the private document.
- The browser stores an exported base64 document key in IndexedDB under the authenticated user ID
  so recovery setup does not depend on structured-clone `CryptoKey` extractability.
- `ACCOUNT_RECOVERY_KEK` remains outside D1 and source control. A D1 export alone does not contain
  the KEK, but the service operator can recover document keys when the KEK and D1 data are both
  available.
- Multi-device unlock requires `ACCOUNT_RECOVERY_KEK`. If the KEK is not configured, recovery setup
  is skipped and a device without its IndexedDB key cannot open an existing encrypted document.

## Public Snapshot Contract

- Publishing serializes the locally decrypted CV and stores that readable payload separately in
  `public_cv` at version 1.
- Public username queries return `publicSnapshot`; they do not return `encryptedDocument` or an
  account recovery key.
- Unpublishing deletes the public snapshot without deleting the private encrypted document.

## Verification

- `yarn workspace @working-cv/server test`
- `yarn workspace @working-cv/web test`
- `yarn workspace @working-cv/server test:integration`
- `yarn workspace @working-cv/web relay:check`
- `yarn test:e2e`
