# OAuth avatar collection

### Decision

During login and account updates, the server collects allowlisted provider avatars into generation-specific R2 objects at `avatars/<userId>/<generationUUID>`.
Managed URLs use the API origin and `/avatars/<userId>?v=<generationUUID>`.
Serve only a completed generation matching both the current account URL and avatar_object registry.
Keep existing managed URLs unchanged. Leave external URLs unchanged when their host is unsupported or collection fails.

### Rationale

Browser PDF export cannot fetch external avatars without CORS permission.
Managed avatars allow public CORS from any origin. The UI, public CV, and PDF exporter can fetch them without credentials.
The server restricts and validates avatar URLs. This prevents arbitrary URL proxying and limits server-side request forgery (SSRF).
Generation keys and conditional account updates prevent concurrent replacement or deletion from overwriting another request's image.

### Local Evidence

- `apps/server/src/avatar-ingest.ts`
- `apps/server/src/avatar-shared.ts`
- `apps/server/src/avatar-lifecycle.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/avatar.ts`
- `apps/server/src/cors.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
