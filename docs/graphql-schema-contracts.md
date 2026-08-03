# GraphQL Schema Contracts

The Pothos schema in [`apps/server/src/graphql`](../apps/server/src/graphql) is the source of truth.
The generated [`apps/server/schema.graphql`](../apps/server/schema.graphql) snapshot is the
contract consumed by Relay and reviewed in pull requests.

## Change Workflow

1. Change the Pothos schema.
2. Update affected operations in
   [`apps/web/src/graphql/documents.ts`](../apps/web/src/graphql/documents.ts).
3. Run `yarn workspace @working-cv/web relay`.
4. Run `yarn workspace @working-cv/server schema:check` and
   `yarn workspace @working-cv/web relay:check`.
5. Commit generated contracts only when their source contract changed.

## Encrypted CV Operations

- `viewer.encryptedDocument` is the authenticated owner's private dashboard envelope. It contains
  ciphertext, nonce, algorithm, schema version, and envelope version.
- `viewer.accountRecovery.available` reports whether `ACCOUNT_RECOVERY_KEK` is configured.
- `viewer.accountRecovery.enabled` reports whether an account-recovery key wrapper exists.
- `saveEncryptedDocument` accepts only the client-generated envelope.
- `enableAccountRecovery` wraps the browser-generated document key with the configured
  `ACCOUNT_RECOVERY_KEK` and stores the wrapper in D1.
- `recoverAccountKey` authenticates the user, unwraps that key on the server, and returns it to the
  signed-in web client.
- `publishCv` accepts an explicit readable public projection, and `unpublishCv` deletes it.
- `cvByUsername.publicSnapshot` is the only public CV content source.
- `changeUsername` preserves the previous username as a time-limited redirect.

## Compatibility Policy

The schema checker compares the generated SDL with `origin/main` by default and rejects breaking
changes. A different fetched ref can be supplied explicitly for branch-aware comparison. Relay
operations compile against the same checked-in SDL.

## Commands

- `yarn workspace @working-cv/server schema`: regenerate the SDL.
- `yarn workspace @working-cv/server schema:check`: compare the SDL with `origin/main`.
- `yarn workspace @working-cv/web relay`: regenerate the SDL and Relay artifacts.
- `yarn workspace @working-cv/web relay:check`: validate the SDL and committed Relay artifacts.
- `GRAPHQL_SCHEMA_BASE_REF=<ref> yarn schema:check`: compare with another fetched ref.

## Troubleshooting

If the base schema cannot be read, fetch the comparison ref and retry. If Relay validation fails,
run the mutating `relay` command, inspect the result, and commit only generated changes caused by
the source contract.
