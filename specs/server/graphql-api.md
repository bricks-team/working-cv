# GraphQL API

## Target

Expose CV read and mutation operations through the GraphQL Yoga endpoint.

## Context

- Worker route: [`apps/server/src/index.ts`](../../apps/server/src/index.ts).
- Schema entry: [`apps/server/src/graphql/schema.ts`](../../apps/server/src/graphql/schema.ts).
- Types: [`apps/server/src/graphql/types.ts`](../../apps/server/src/graphql/types.ts).
- Mutations: [`apps/server/src/graphql/mutations.ts`](../../apps/server/src/graphql/mutations.ts).
- Browser client: [`apps/web/src/lib/browser-api/client.ts`](../../apps/web/src/lib/browser-api/client.ts).

## Contract

- `viewer` returns the current authenticated user's CV or `null`.
- `cvByUsername` resolves a current or unexpired previous username and returns a public CV handle or
  `null`.
- `viewer.encryptedDocument` returns the authenticated user's ciphertext envelope.
- `viewer.accountRecovery.enabled` reports whether a recovery wrapper exists.
- `Cv.publicSnapshot` returns the explicit public snapshot.
- `saveEncryptedDocument` stores an envelope without accepting private CV fields. An optional
  `documentKey` argument wraps account recovery in the same request when `ACCOUNT_RECOVERY_KEK` is
  configured.
- `enableAccountRecovery` wraps and stores the authenticated user's document key.
- `recoverAccountKey` unwraps and returns that key to the authenticated user.
- `publishCv` stores a user-selected public projection.
- `unpublishCv` deletes the public projection.
- `changeUsername` validates the new username and records a time-limited redirect for the previous
  username.
- Authenticated mutations reject a missing user ID with `UNAUTHENTICATED`. Input validation and
  unavailable recovery states use the codes defined in
  [`mutations.ts`](../../apps/server/src/graphql/mutations.ts).
- Schema changes regenerate `schema.graphql` and Relay artifacts.

## Done

- Queries and mutations match the generated schema and Relay artifacts.
- Unauthorized and validation failures are represented as GraphQL errors.
- Private CV content is not returned through the encrypted dashboard query as readable fields.

## Verification

- Run `yarn workspace @working-cv/web relay:check`.
- Run `yarn workspace @working-cv/server test`.
