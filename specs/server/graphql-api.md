# GraphQL API

## Target

Expose CV read and mutation operations through the GraphQL Yoga endpoint.

## Context

- Worker route: `apps/server/src/index.ts`.
- Schema entry: `apps/server/src/graphql/schema.ts`.
- Types: `apps/server/src/graphql/types.ts`.
- Mutations: `apps/server/src/graphql/mutations.ts`.
- Context: `apps/server/src/graphql/context.ts`.
- Same-origin proxy: `apps/web/src/app/api/graphql/route.ts`.

## Contract

- `viewer` returns the current authenticated user's CV or `null`.
- `cvByUsername` returns a public CV by username or `null`.
- `viewer.encryptedDocument` returns the authenticated user's ciphertext envelope.
- `viewer.legacyDocument` returns legacy readable content only before encrypted migration.
- `Cv.publicSnapshot` returns the explicit public snapshot.
- `saveEncryptedDocument` stores an envelope without accepting private CV fields.
- `publishCv` stores a user-selected public projection.
- `finalizeLegacyMigration` deletes legacy CV rows after encrypted storage exists.
- Mutations must require a user id and return GraphQL errors with stable codes.
- Schema changes must regenerate `schema.graphql` and Relay artifacts.

## Done

- Queries and mutations match the generated schema and Relay artifacts.
- Unauthorized and validation failures are represented as GraphQL errors.
- Private CV content is not returned through the encrypted dashboard query as readable fields.

## Verification

- Run `yarn workspace @working-cv/web relay:check`.
- Run `yarn workspace @working-cv/server test`.
