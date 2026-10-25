# Dependency runtime contracts

- Reviewed: 2026-10-18

### Sources

- [github.com migration 1.x.md](https://github.com/cloudflare/workers-oauth-provider/blob/main/docs/migration-1.x.md)
- [rolldown.rs OutputOptions.codeSplitting](https://rolldown.rs/reference/OutputOptions.codeSplitting)
- [tanstack.com server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions)
- [www.better-auth.com database](https://www.better-auth.com/docs/concepts/database)

### Adopt

- Fix the OAuth canonical resource to `/mcp` on the validated `BETTER_AUTH_URL` origin.
- Helpers and handlers for one binding share options and owner-protected KV. Require S256 PKCE and reject other resources.
- Use `setResponseHeader` and `appendResponseHeader` for SSR session responses. Do not mutate read-only header snapshots.
- Split React, Motion, Zod, editor, and UI primitive runtimes into explicit shared chunks to preserve bundle-size limits.
- Retain nullable `account.password` for Better Auth's schema check. Social login does not enable password login.

### Do Not Adopt

- Do not derive token audiences from request Host headers or accept grants for other resources.
- Do not disable SDK schema checks.

### Provenance

- The original review checked OAuth Provider 1.2.3 migration guidance, TanStack Start 1.169.3 APIs, and Better Auth 1.7.10 schema requirements.
- No example code or user data is copied.

### Local Evidence

- `apps/server/src/entry.ts`
- `apps/server/src/entry-oauth.test.ts`
- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0013_auth-account-password.sql`
- `apps/server/src/auth-session.test.ts`
- `apps/web/vite.config.ts`
- `apps/web/scripts/verify-client-bundle.mjs`
- `apps/web/src/lib/session.functions.ts`
- `apps/web/src/lib/session.functions.test.ts`
