# Local development

## Install tools and dependencies

Use the latest Node release in the major selected by [`.node-version`](../.node-version).
The root [`package.json`](../package.json) defines the supported range and Yarn version.

1. Select a compatible Node version in your version manager.
2. Enable the Yarn launcher with `corepack enable`.
3. Run `yarn install --immutable` from the repository root.
4. Run `yarn codegen` to generate GraphQL, Relay, and Paraglide outputs.
5. Install the browser used by regression tests with `yarn playwright install chromium`.

If Corepack is unavailable, invoke the committed Yarn release with Node.
Use the `yarnPath` from [`.yarnrc.yml`](../.yarnrc.yml) instead of downloading a different Yarn version.

## Configure local authentication

If `apps/server/.env` does not exist, copy [`apps/server/.env.example`](../apps/server/.env.example) to that path.
Replace both placeholder secrets before starting the server.
Generate distinct random values for `BETTER_AUTH_SECRET` and `CV_DOCUMENT_KEY_V1`.
Each value can contain 32 random bytes encoded as base64url:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Keep these values in the ignored local file. Retain encryption keys while their local data remains necessary.
The template uses the local API on port 8787 and web application on port 3000.
For manual social login, configure a provider's client ID and secret together, with its local callback URL.
Browser tests supply isolated accounts and configuration through their test harness.

Wrangler loads local secrets from `.env` beside its configuration.
If `.dev.vars` exists, Wrangler ignores `.env` values; use one file convention.
See [Cloudflare's local secret handling](https://developers.cloudflare.com/workers/configuration/secrets/#local-development-with-secrets).

The web application already declares its development API URL in [`apps/web/.env.development`](../apps/web/.env.development).
For local overrides, use ignored `apps/web/.env.local` and keep API and allowed web origins consistent.
Never put server secrets in a `VITE_` variable.

## Run the workspaces

Run `yarn dev` to start the API, web application, and Storybook together.
The API development command applies migrations to local D1 before starting Wrangler.

| Workspace | Command                                    | Address                 |
| --------- | ------------------------------------------ | ----------------------- |
| API       | `yarn workspace @working-cv/server dev`    | `http://localhost:8787` |
| Web       | `yarn workspace @working-cv/web dev`       | `http://localhost:3000` |
| Storybook | `yarn workspace @working-cv/storybook dev` | `http://localhost:6006` |

Stop development servers before browser verification so the test harness can own its ports.
For different test ports, set `E2E_SERVER_PORT` and `E2E_WEB_PORT` together.
Follow [quality](QUALITY.md) for verification and dependency maintenance.
Follow [operations](OPERATIONS.md) for remote deployment and recovery.
