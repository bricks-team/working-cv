# Profile Settings and Username Reservation

- Reviewed: 2026-08-02

### Sources

- [Better Auth database model and additional-field guidance](https://better-auth.com/docs/concepts/database)
- [Better Auth user update API guidance](https://better-auth.com/docs/concepts/users-accounts)

### Adopt

- Keep username reservation in a server-owned transaction so availability checks and persistence share one boundary.
- Use a 30-day temporary redirect for prior usernames and make them available after expiry.
- Maintain a single baseline D1 migration because the database was intentionally reset before launch.

### Do Not Adopt

- Do not retain compatibility migrations or data transforms for removed pre-launch tables.
- Do not add permanent username aliases or scheduled cleanup infrastructure.

### Local Evidence

- Schema baseline: `apps/server/drizzle/0000_baseline.sql`
- Current persistence model: `apps/server/src/db/schema.ts`
- Username reservation behavior: `apps/server/src/graphql/mutations.ts`
- Public username routing: `apps/web/src/routes/$username.tsx`

### Provenance

Better Auth documentation confirms the boundary for standard user-field updates. The username reservation model, D1 baseline, and public-route behavior are original working.cv implementation decisions.
