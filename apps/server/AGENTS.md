# Server Workspace Instructions

## Scope

This workspace is `@working-cv/server`, the standalone Cloudflare Worker that owns authentication, GraphQL, and D1 persistence. Repository-level rules in the root `AGENTS.md` also apply here.

## Architecture

- Keep the Worker entrypoint thin. Put authentication in `src/auth.ts`, environment contracts in `src/env.ts`, database code in `src/db/`, and GraphQL code in `src/graphql/`.
- Build the GraphQL schema with Pothos and serve it through graphql-yoga. Preserve Relay-compatible node IDs, pagination, and mutation payloads.
- Treat the D1 binding and parsed environment as request-scoped dependencies. Validate configuration without logging secret values.
- Keep Drizzle schema changes in `src/db/schema.ts` and generate additive migrations under `drizzle/`.
- Do not access remote D1, apply remote migrations, deploy Workers, or mutate Cloudflare secrets unless the user explicitly requests it.

## Generated Files And Contracts

- `schema.graphql` and Drizzle metadata are generated artifacts; regenerate them with the workspace scripts rather than editing them manually.
- After changing the GraphQL schema, run `yarn workspace @working-cv/web relay` so the schema and Relay artifacts remain synchronized.
- Local development variables belong in `apps/server/.env`; keep real credentials out of Git and update `.env.example` when the contract changes.

## Verification

Prioritize tests for environment and secret safety, authentication and authorization, GraphQL and schema contracts, D1 isolation, validation boundaries, and persistence semantics. Prefer table-driven cases when multiple inputs exercise the same contract.

Run commands from the repository root:

- `yarn workspace @working-cv/server test` for unit tests.
- `yarn workspace @working-cv/server test:integration` for migrations and representative local D1 operations.
- `yarn workspace @working-cv/server typecheck` for TypeScript.
- `yarn workspace @working-cv/server build` for the Worker production bundle.
- `yarn workspace @working-cv/web relay:check` after GraphQL contract changes.

Use the allowed `root` commit scope for server-only commits because the repository commit policy does not define a `server` scope.
