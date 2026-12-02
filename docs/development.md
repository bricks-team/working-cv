# Local development

## Install tools and dependencies

Use the latest release of the Node major version in [`.node-version`](../.node-version).
The root [`package.json`](../package.json) pins Bun and declares the Node version range.
Wrangler and Vite run with Node. Repository scripts and dependency installation use Bun.

1. Select a compatible Node version.
2. Install the pinned [Bun](https://bun.com/docs/installation) version.
3. Run `bun install --frozen-lockfile` at the repository root.
4. Generate GraphQL, Relay, and Paraglide outputs with `bun run codegen`.
5. Install Aside CLI and verify access with `aside --version`.

The repository disables Bun's automatic environment file loading with `env = false` in the root, web, and server Bun configuration files. Vite and Wrangler load their own environment files.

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

## Run the workspaces

Run `bun run dev` to start the API, web application, and Storybook.
The API command applies local D1 migrations before starting Wrangler.

| Workspace | Command                                      | Address                 |
| --------- | -------------------------------------------- | ----------------------- |
| API       | `bun run --filter @working-cv/server dev`    | `http://localhost:8787` |
| Web       | `bun run --filter @working-cv/web dev`       | `http://localhost:3000` |
| Storybook | `bun run --filter @working-cv/storybook dev` | `http://localhost:6006` |

Follow the [browser verification contract](QUALITY.md#browser-evidence).
Follow [quality](QUALITY.md) for verification and dependency maintenance.
Follow [operations](OPERATIONS.md) for remote deployment and recovery.
