# Relay and GraphQL contracts

- Reviewed: 2026-10-25

### Sources

- [Relay queries](https://relay.dev/docs/guided-tour/rendering/queries/)
- [Relay fragments](https://relay.dev/docs/guided-tour/rendering/fragments/)
- [Global object identification](https://relay.dev/graphql/objectidentification.htm)
- [Cursor connections](https://relay.dev/graphql/connections.htm)

### Adopt

- Keep page queries and colocated child fragments with generated artifacts.
- Use stable object IDs for query and mutation normalization. Node refetch preserves identity fields and applies owner authorization.
- Let Relay own normalized caching. Cancel abandoned requests through the network observable.
- Keep bounded samples distinct from paginated connections.

### Do Not Adopt

- Do not serialize query references through Start loaders without a retention and hydration contract.
- Do not split the versioned CV payload without replacing its atomic revision and publication guarantees.
- Do not add unused connection adapters to bounded lists.

### Provenance

- Reviewed official Relay v21.0.1 documentation and the object-identification and connection specifications.
- Apply behavior contracts only. No example source or documentation text is copied.
- Local Start serialization and encrypted document storage constrain adoption; these are repository decisions rather than Relay requirements.

### Local Evidence

- `docs/relay.md`
- `apps/web/src/lib/relay/environment.ts`
- `apps/web/src/lib/relay/environment.test.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-root.graphql.ts`
- `apps/server/src/graphql/types.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/src/graphql/cv-document.test.ts`
