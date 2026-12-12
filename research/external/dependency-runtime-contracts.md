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

A configured resource identity keeps OAuth grants independent of untrusted request hosts.

## Do Not Adopt

Request headers are not authorities for OAuth audiences or correlation IDs. Schema checks and payload privacy still apply during upgrades.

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
