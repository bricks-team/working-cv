# Relay and GraphQL contracts

- Reviewed: 2026-10-25

## Sources

- [Relay queries](https://relay.dev/docs/guided-tour/rendering/queries/)
- [Relay fragments](https://relay.dev/docs/guided-tour/rendering/fragments/)
- [Global object identification](https://relay.dev/graphql/objectidentification.htm)
- [Cursor connections](https://relay.dev/graphql/connections.htm)

## Adopt

Stable IDs let mutation results update existing records without a second response cache.

## Do Not Adopt

A serialized query reference lacks a defined retention lifetime. Partial document writes would need new revision and publication guarantees.

## Provenance

- Reviewed official Relay v21.0.1 documentation and the object-identification and connection specifications.
- Apply behavior contracts only. No example source or documentation text is copied.
- Start serialization and encrypted document storage limit what this repository adopts. Relay does not require these decisions.

## Local Evidence

- `apps/web/src/lib/relay/environment.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.graphql.ts`
- `apps/server/src/graphql/types.ts`
- `apps/server/src/graphql/mutations.ts`
