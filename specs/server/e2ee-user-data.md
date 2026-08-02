# End-to-End Encrypted User Data

## Target

Store private CV content as client-encrypted data while retaining authenticated editing and intentional public publishing.

## Context

- The current D1 schema stores readable profile, position, and project fields.
- The dashboard currently loads and mutates those fields through GraphQL.
- The public username route needs a readable published projection.
- The server must authenticate access without receiving the private document plaintext.

## Contract

- The browser owns the private CV document model and encryption key lifecycle.
- Private document encryption uses AES-256-GCM with a fresh nonce per encryption and authenticated owner/schema metadata.
- The private document envelope contains ciphertext, nonce, algorithm version, schema version, and wrapped DEK metadata.
- The server stores and returns the envelope only after checking the authenticated owner.
- The server never accepts private CV fields through the encrypted document API. Legacy field mutations remain for existing clients during migration and are not used by the encrypted dashboard.
- Recovery uses a user-held secret or an approved existing device. Server-side recovery is unavailable.
- Public publishing accepts a deliberate snapshot of the locally decrypted CV and stores it separately.
- Private document identifiers are opaque and are not used as plaintext lookup indexes.
- Every envelope and key wrapper includes a version for rotation and migration.

## Non-goals

- Private content search or server-side indexing.
- Automatic public publication.
- Recovery after loss of every recovery secret and unlocked device.
- Encryption of data that the user deliberately publishes.

## Done when

- Dashboard reads and writes private CV content through the encrypted document contract.
- The D1 migration contains encrypted document and public snapshot storage.
- Public CV pages read only the public snapshot.
- Legacy readable data is migrated through an explicit, tested path.
- Tamper, wrong-key, recovery, ownership, and publication-boundary tests pass.

## Verification

- `yarn workspace @working-cv/server test`
- `yarn workspace @working-cv/web test`
- `yarn workspace @working-cv/server typecheck`
- `yarn workspace @working-cv/web typecheck`
- `yarn lint`
- `yarn schema:check`
- `yarn test:e2e`
