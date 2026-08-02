# Username Reservation and Redirects

### Decision

- Normalize and validate usernames on the server, then update ownership and reserve the previous username in one database batch.
- Keep a previous username reserved for 30 days and resolve it to the owner's current canonical username during that period.
- Allow the same owner to reclaim a previous username and allow any user to claim it after expiration.
- Maintain one complete pre-launch D1 baseline instead of compatibility migrations for removed schemas.

### Rationale

- The server is the only boundary that can make username ownership, redirect reservation, and persistence atomic.
- Temporary redirects protect recently shared public links without creating permanent aliases or indefinite namespace occupation.
- The product has no production migration history to preserve, so a single baseline describes the deployed schema more clearly than superseded pre-launch migrations.
- Current specs cover authentication and public lookup at a higher level but do not record the reservation duration, reclamation behavior, or baseline rationale.

### Local Evidence

- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/data.ts`
- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0000_baseline.sql`
- `apps/server/src/graphql/__tests__/encrypted-document.test.ts`
- `apps/web/src/routes/$username.tsx`
