# Relay

## Target

Keep GraphQL schema changes synchronized with Relay compiler artifacts.

## Context

- Relay config: [`apps/web/relay.config.json`](../../apps/web/relay.config.json).
- Schema output: [`apps/server/schema.graphql`](../../apps/server/schema.graphql).
- Operations: [`apps/web/src/graphql/documents.ts`](../../apps/web/src/graphql/documents.ts).
- Generated artifacts: [`apps/web/src/__generated__`](../../apps/web/src/__generated__).
- Runtime environment: [`apps/web/src/lib/relay`](../../apps/web/src/lib/relay).

## Contract

- Page-level route components own queries or render a page root that owns the route query.
- Child components declare fragments or receive typed data.
- Relay artifacts are regenerated when queries, fragments, mutations, or the schema change.

## Done

- `schema.graphql` and generated files match source queries and server schema.
- No hand-written edits are made inside `src/__generated__`.

## Verification

- Run `yarn workspace @working-cv/web relay:check`.
- Run `yarn workspace @working-cv/web typecheck`.
