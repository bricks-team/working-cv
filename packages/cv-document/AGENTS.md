# CV document guidance

Web, GraphQL, and MCP share this schema and public-field extraction contract.

- Validate stored input with `cvDocumentSchema`. Create public payloads with `createPublicCvDocument`.
- Keep format versions separate from storage revisions. Storage revisions detect write conflicts.
- Do not add browser-only or server-only dependencies.
- Test field, size, visibility, and reference-integrity changes.
