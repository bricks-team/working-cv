# Relay and GraphQL

Relay owns normalized server state. React owns unsaved editor drafts and transient interface state.

## Query ownership

A route or page root owns each query. A child with independent data requirements owns a colocated fragment.
Keep GraphQL definitions in adjacent `*.graphql.ts` files. Import compiler artifacts at runtime.
Pass fragment references to consumers and read them with `useFragment`.

Use `store-and-network` when returning to the editor. Keep draft payloads paired with their original revision during background refresh.
A failed save must preserve the draft. A revision conflict requires a fresh read and an explicit merge or retry.
Keep Suspense boundaries inside persistent navigation. Range changes can defer query variables while the previous chart remains visible.

The current Start routes serialize loader data. Do not serialize a `PreloadedQuery` or a Relay environment through those loaders.
Dashboard and insights queries start in their client page roots. This retains one extra client fetch after the authenticated route loads.
If route preloading is added, define query retention, disposal, SSR isolation, and hydration before replacing these roots.

## Store and transport

Use one browser environment and a fresh environment for each server request.
Do not add a response cache beside Relay's normalized store.
The network observable cancels its HTTP request when Relay disposes the operation.
Server responses remain private and non-cacheable. GraphQL errors must reach Relay callers.
A full-document logout discards browser state. Do not reuse the environment across authenticated browser identities.

## Server identity and mutations

Pothos owns the Node interface and global IDs. `node(id)` must return the same fields as the matching `viewer` object.
Private Node refetch requires the authenticated owner. Public CV lookups expose only the published snapshot and public identity.
Mutation results include the affected `Cv.id` and changed fields so Relay updates existing records.
Username and language mutations return `Cv`; MCP aliases preserve its language tool's `locale` result name.

The CV payload is a versioned document shared by web, GraphQL, MCP, encryption, history, and backup.
Keep that atomic payload contract. Do not split its fields into independent mutations without replacing revision and publication checks.
Binary images, authentication, and streamed backups retain their HTTP endpoints. GraphQL owns CV data and owner metadata.

## Lists and request limits

Explore shows a bounded recent sample. Directory search returns at most eight results.
These lists do not need Relay connections because their interfaces do not paginate.
`discoverableCvs` currently exposes `items` and `nextCursor`; it is not a Relay connection.
If a paginated client consumes it, replace that contract with `edges`, opaque cursors, and `pageInfo` together with its tests.
Do not add an unused pagination adapter.

Validate input, body size, depth, selections, and aliases before execution.
Disable request batching and protect every owner resolver with the server's owner-data boundary.

See [source evidence](../research/external/relay-graphql.md) and the [behavior spec](../specs/relay.md).
