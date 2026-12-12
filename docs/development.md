# Local development

## Install tools and dependencies

1. Select a compatible Node version.
2. Install the pinned [Bun](https://bun.com/docs/installation) version.
3. Run `bun install --frozen-lockfile` at the repository root.
4. Generate GraphQL, Relay, and Paraglide outputs with `bun run codegen`.
5. Install Aside CLI and verify access with `aside --version`.

## Configure local authentication

If `apps/server/.env` is absent, copy [`apps/server/.env.example`](../apps/server/.env.example) to that path.
Before you start the server, replace `BETTER_AUTH_SECRET` and `CV_DOCUMENT_KEY_V1` with distinct random values.
Generate each value from 32 random bytes in base64url:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Keep these values in the ignored local file. Retain encryption keys while you need their local data.
The template uses API port 8787 and web port 3000.
For manual social login, set the provider's client ID, secret, and local callback URL together.

Wrangler loads secrets from `.env` beside its configuration.
If `.dev.vars` exists, Wrangler ignores `.env`. Use one convention.
See [Cloudflare's local secret handling](https://developers.cloudflare.com/workers/configuration/secrets/#local-development-with-secrets).

[`apps/web/.env.development`](../apps/web/.env.development) declares the web application's API URL.
To override the API URL for one run, set `VITE_SERVER_URL` in the shell before starting Vite.
Keep the API and allowed web origins consistent.
Never put server secrets in a `VITE_` variable.

Run `bun run dev`. See [operations](OPERATIONS.md) for deployment and recovery.
