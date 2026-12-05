# Dependency runtime contracts

- Reviewed: 2026-11-01

## Sources

- [github.com migration 1.x.md](https://github.com/cloudflare/workers-oauth-provider/blob/main/docs/migration-1.x.md)
- [rolldown.rs OutputOptions.codeSplitting](https://rolldown.rs/reference/OutputOptions.codeSplitting)
- [tanstack.com server functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions)
- [www.better-auth.com database](https://www.better-auth.com/docs/concepts/database)
- [Yoga 6 migration](https://the-guild.dev/graphql/yoga-server/docs/migration/migration-from-yoga-v5)
- [Yoga 6 release contracts](https://github.com/graphql-hive/graphql-yoga/releases/tag/graphql-yoga%406.0.0)
- [jsdom runtime requirements](https://registry.npmjs.org/jsdom/30.1.3)
- [Cloudflare local secrets](https://developers.cloudflare.com/workers/configuration/secrets/#local-development-with-secrets)
- [Glob cancellation advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
- [Glob ignore pattern advisory](https://github.com/advisories/GHSA-qxr8-q827-836c)
- [Minimatch amplification advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- [Minimatch cache advisory](https://github.com/advisories/GHSA-3924-r96c-gp9w)

- [MDN form-action directive](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/form-action)

## Adopt

- Allow the validated OAuth callback origin in the approval form policy. Browser handling of form redirects differs.
- Fix the OAuth canonical resource to `/mcp` on the validated `BETTER_AUTH_URL` origin.
- Helpers and handlers for one binding share options and owner-protected KV. Require S256 PKCE and reject other resources.
- Use `setResponseHeader` and `appendResponseHeader` for SSR session responses. Do not mutate read-only header snapshots.
- Split React, Zod, editor, and UI primitive runtimes into explicit shared chunks to preserve bundle-size limits.
- Retain nullable `account.password` for Better Auth's schema check. Social login does not enable password login.
- The Node 22.22.2 minimum came from the former jsdom 30.1.3 test dependency. The root manifest retains that minimum.
- Await Yoga request handling and use the native Fetch API. Keep the application's two-million-byte limit before Yoga parses JSON.
- Disable Yoga request logging and request identifiers. Keep masked errors and private response headers under the application's control.
- Use the server's ignored `.env` file for local secrets. If `.dev.vars` exists, Wrangler ignores the values in `.env`.
- Resolve the docgen plugin's Glob 13 dependency to Glob 14.0.6 until its dependency range includes a fixed release.
- Glob 14 supports Node 22 and depends on Minimatch 11. Verify the plugin through the Storybook build.
- Keep Glob within its current range and update Minimatch to a patched 11.x release for the cache advisory.

## Do Not Adopt

- Do not derive token audiences from request Host headers or accept grants for other resources.
- Do not disable SDK schema checks.
- Do not introduce request payload logging or client-selected correlation identifiers during dependency upgrades.

## Provenance

- Review official runtime and migration contracts. Package manifests and the lockfile own installed versions.
- No example code or user data is copied.

## Local Evidence

- `apps/server/src/oauth-consent-page.ts`
- `apps/server/src/entry.ts`
- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0013_auth-account-password.sql`
- `apps/web/vite.config.ts`
- `apps/web/scripts/verify-client-bundle.mjs`
- `apps/web/src/lib/session.functions.ts`
- `package.json`
- `.node-version`
- `apps/server/src/graphql/handler.ts`
- `apps/server/.env.example`
- `docs/development.md`
