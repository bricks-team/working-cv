# Local development

## Install tools and dependencies

Use the latest release of the Node major version in [`.node-version`](../.node-version).
The root [`package.json`](../package.json) specifies the Node range and Yarn version.

1. Select a compatible Node version.
2. Enable Yarn with `corepack enable`.
3. Run `yarn install --immutable` at the repository root.
4. Generate GraphQL, Relay, and Paraglide outputs with `yarn codegen`.
5. Install Aside CLI and verify access with `aside --version`.

Without Corepack, run the committed Yarn release with Node. Find its `yarnPath` in [`.yarnrc.yml`](../.yarnrc.yml).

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
Browser tests provide isolated accounts and configuration.

Wrangler loads secrets from `.env` beside its configuration.
If `.dev.vars` exists, Wrangler ignores `.env`. Use one convention.
See [Cloudflare's local secret handling](https://developers.cloudflare.com/workers/configuration/secrets/#local-development-with-secrets).

[`apps/web/.env.development`](../apps/web/.env.development) declares the web application's API URL.
To override the API URL, use the ignored `apps/web/.env.local` file. Keep the API and allowed web origins consistent.
Never put server secrets in a `VITE_` variable.

## Run the workspaces

Run `yarn dev` to start the API, web application, and Storybook.
The API command applies local D1 migrations before starting Wrangler.

| Workspace | Command                                    | Address                 |
| --------- | ------------------------------------------ | ----------------------- |
| API       | `yarn workspace @working-cv/server dev`    | `http://localhost:8787` |
| Web       | `yarn workspace @working-cv/web dev`       | `http://localhost:3000` |
| Storybook | `yarn workspace @working-cv/storybook dev` | `http://localhost:6006` |

Follow the [browser verification contract](QUALITY.md#browser-evidence).
For isolated browser fixtures, start `yarn workspace @working-cv/server dev:e2e` and the web development server.
The fixture server resets its local test database. Do not point `E2E_PERSIST_TO` at retained data.
Before you start fixture servers, stop development servers that use the same ports.
To change test ports, set `E2E_SERVER_PORT` and `E2E_WEB_PORT` together.
Follow [quality](QUALITY.md) for verification and dependency maintenance.
Follow [operations](OPERATIONS.md) for remote deployment and recovery.
