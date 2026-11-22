# Server guidance

This Worker owns authentication, GraphQL, CV storage, and D1 persistence.

- Keep `src/entry.ts` and `src/index.ts` thin. They connect security, OAuth, application routes, and scheduled work.
- Put authentication in `src/auth.ts`, environment contracts in `src/env.ts`, and database code in `src/db`.
- Pothos defines `src/graphql` schemas. GraphQL Yoga serves `/api/graphql`.
- Follow the [Relay contract](../../docs/relay.md) for identity, mutation results, authorization, and pagination.
- Inject validated bindings and environment values per request. Never log secrets.
- Scope private reads and writes to the authenticated `userId`. Public reads use `public_cv` only.
- Use `ownerData(ctx)` for owner data in GraphQL and MCP.
- The owner-data API uses the authenticated owner for every operation. Do not expose target user IDs, arbitrary SQL, or mutable query builders.
- Public reads, authentication, backup, cleanup, and operations validate their own access conditions.
- The server enforces these access conditions. D1 does not enforce row-level security for these operations.
- Limit user input and operation cost before execution. Use Drizzle parameter bindings.
- `src/db/schema.ts` owns the schema. Retain applied migrations and generated metadata for fresh databases and recovery.
- Do not retain unused tables or runtime compatibility layers.

After a GraphQL change, regenerate artifacts as described in the [web guide](../web/AGENTS.md).
After a D1 change, generate an additional migration with `yarn workspace @working-cv/server db:generate`.
Run `yarn workspace @working-cv/server test:integration`. Follow the [applied migration check](../../docs/OPERATIONS.md#deployment-and-schema-checks).
Update `.env.example` when the local environment contract changes. Never commit credentials.
