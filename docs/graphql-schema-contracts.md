# GraphQL Schema Contracts

The Pothos schema in `apps/server/src/graphql` is the source of truth. The generated
`apps/server/schema.graphql` snapshot is the contract consumed by Relay and reviewed across
revisions.

## Change Workflow

1. Change the Pothos schema.
2. Run `yarn workspace @working-cv/web relay`.
3. Update affected Relay operations and rerun the compiler.
4. Run `yarn schema:check` to compare with `origin/main`.
5. Commit the schema snapshot and Relay artifacts with their source changes.

## Encrypted CV Operations

- `viewer.encryptedDocument` is the private dashboard envelope. Its fields are ciphertext, nonce, wrapped key, recovery salt, algorithms, and version metadata.
- `viewer.legacyDocument` is a migration-only projection and is `null` after an encrypted envelope exists.
- `saveEncryptedDocument` accepts only the client-generated envelope.
- `publishCv` accepts the explicit public projection.
- `finalizeLegacyMigration` removes legacy CV rows after publication.
- `cvByUsername.publicSnapshot` is the only public CV content source.

## Compatibility Policy

Use expand, migrate, contract. Add a replacement first, migrate and deploy clients, deprecate the
old field with a replacement reason, then remove it only after supported clients cannot issue the
old operation. Deprecated removal remains a breaking change.

## Commands

- `yarn workspace @working-cv/web relay`: regenerate SDL and Relay artifacts.
- `yarn workspace @working-cv/web relay:check`: validate committed artifacts and SDL.
- `yarn schema:check`: regenerate SDL and classify changes against `origin/main`.
- `yarn workspace @working-cv/server schema:check <ref>`: compare an already generated SDL against
  another fetched ref.
- `GRAPHQL_SCHEMA_BASE_REF=<ref> yarn schema:check`: regenerate the SDL and compare against another
  fetched ref.

## Troubleshooting

If the base schema cannot be read, fetch the ref and retry. If Relay validation fails, run the
mutating `relay` command and commit the resulting artifacts. If a breaking change is intentional,
restructure it into expand, migrate, and contract deployments rather than bypassing the check.

## Registry Upgrade

Keep the Git-backed gate until multiple independently released clients, usage-aware deprecation,
multi-environment checks, or cross-team ownership require a registry. The deterministic SDL becomes
the registry publication input, so Relay and server ownership do not change.
