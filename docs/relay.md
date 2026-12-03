# Relay and GraphQL

Relay owns normalized server state. React owns unsaved editor drafts and transient interface state.

## Query ownership

Each query belongs to a route or page root. If a child needs its own data, put its fragment next to that child.
Keep GraphQL definitions in adjacent `*.graphql.ts` files. Import generated artifacts at runtime.
Pass fragment references to consumers. Read them with `useFragment`.

During background refresh, keep each draft paired with its original revision.
Preserve the draft on save failure. If revisions conflict, read the document again. Then explicitly merge or retry.
Keep Suspense boundaries inside persistent navigation. Range changes can defer query variables to keep the previous chart visible.

Start routes serialize loader data. Do not serialize a `PreloadedQuery` or Relay environment through them.
After authentication, the workspace layout starts the dashboard query for the selected résumé with `store-and-network`. My CV reads it with `store-only`. The editor uses `store-or-network` because publishing settings can request a different résumé from the one in the sidebar.
Insights starts its own range query in the page.
Before adding route preloading, define query retention, disposal, SSR isolation, and hydration.

## Store and transport

Use one browser environment and a fresh environment for each server request.
Keep GraphQL responses in Relay. Only company and school autocomplete cache display lists separately.
Each autocomplete retains up to 50 lists, keyed by locale and search text.
The same directory record can have different display names in different locales.
The network observable cancels HTTP requests when Relay disposes operations.
Keep server responses private and non-cacheable. Pass GraphQL errors to Relay callers.
A full-document logout discards browser state. Do not reuse the environment across authenticated identities.

## Server identity and mutations

Pothos owns the Node interface and global IDs. `node(id)` must return the same fields as the matching `viewer` object.
Private Node refetch requires the authenticated owner. Public CV lookups expose only the published snapshot and public identity.
Mutation results include `Cv.id` and changed fields so Relay updates existing records.
Read and save the same `document(resumeId:)`. Omit the ID for the default résumé. Each named résumé has its own revision.
To create a blank résumé, omit the source revision from `saveCvVariant`. To copy, pass the selected revision and the source ID, if named.
Username and language mutations return `Cv`. An MCP alias preserves the language tool's `locale` result name.

The versioned CV document is shared by web, GraphQL, MCP, encryption, history, and backup.
Keep document writes atomic. Before you split document fields into mutations, replace the revision and publication checks.
Publishing and syncing check both the private revision and the account's selected résumé ID. Switching a live source checks its reviewed revision, the previous source, token, and visibility in the same transaction that replaces the snapshot. An unset source ID means the default résumé.

Papers use optional `papers` and `paperOrder` document fields. Each paper requires an identifier, title, and visibility.
Optional fields include authors, venue, description, URL, and publication month in `startDate`.
Awards use optional `awards` and `awardOrder` fields. Each award has an identifier, title, and visibility.
Awards can also include an issuer, description, URL, and month in `startDate`.
Older documents can omit either section. D1 stores these sections in existing document, history, and public snapshot payloads.

The optional `sectionLayout` lists section identifiers in display order with an enabled flag.
Readers append unlisted sections in default order. Open source is off by default.
Open-source contributions use project records with `section: "openSource"` and share the project order and image handling.
Disabling a section keeps its draft entries but removes them from public snapshots and PDF exports.

Profile contact email is optional and independent of account email. Published CVs and exported PDFs can show it.
The editor uses `contactLocation` for the combined location or address. Legacy documents keep both original fields.
If a user edits the combined field, the editor removes the legacy fields. Explore does not index the combined value.
Binary images, authentication, and streamed backups use HTTP endpoints. GraphQL owns CV data and owner metadata.

## Lists and request limits

Explore shows a bounded recent sample. Directory search returns at most eight results.
These lists do not paginate and need no Relay connections.
`discoverableCvs` exposes `items` and `nextCursor`, not a Relay connection.
If a paginated client uses it, replace the contract and tests with `edges`, opaque cursors, and `pageInfo`.
Do not add an unused pagination adapter.

Validate input, body size, depth, selections, and aliases before execution.
Disable request batching and protect every owner resolver with the server's owner-data boundary.

See [source evidence](../research/external/relay-graphql.md) and the [behavior spec](../specs/relay.md).
