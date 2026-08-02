# Username Reservation and Redirects

### Decision

- Normalize and validate username changes at the server boundary.
- Change the current username and reserve the previous username for 30 days in one database batch.
- Resolve an active previous username to its owner's current canonical username for public lookups.
- Let the owner reclaim a reserved username and release the username to other users after the reservation expires.

### Rationale

- The server owns username validation, authenticated ownership changes, reservation persistence, and public lookup resolution.
- A single database batch coordinates the username change, expired-reservation cleanup, owner reclamation, and reservation of the outgoing username.
- The 30-day redirect window protects recently shared public URLs without creating permanent aliases or occupying the namespace indefinitely.

### Local Evidence

- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/data.ts`
- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0000_baseline.sql`
- `apps/server/src/graphql/__tests__/encrypted-document.test.ts`
