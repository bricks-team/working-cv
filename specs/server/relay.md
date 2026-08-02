# Relay

## Target

Keep GraphQL schema changes synchronized with Relay compiler artifacts.

## Context

- Relay config: `apps/web/relay.config.json`.
- Schema output: `apps/server/schema.graphql`.
- Generated artifacts: `apps/web/src/__generated__`.
- Load helpers: `apps/web/src/lib/relay`.

## Contract

- Page-level components own route queries.
- Child components declare fragments or receive typed data.
- Relay artifacts must be regenerated when queries, fragments, mutations, or the
  schema change.

## Done

- `schema.graphql` and generated files match source queries and server schema.
- No hand-written edits are made inside `src/__generated__`.

## Verification

- Run `yarn workspace @working-cv/web relay:check`.
- Run `yarn workspace @working-cv/web typecheck`.
