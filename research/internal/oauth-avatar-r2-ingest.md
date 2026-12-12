# OAuth avatar collection

## Decision

Provider avatars use generation-specific managed copies when collection succeeds. Unsupported or failed imports retain the existing URL.

## Rationale

Browser PDF export cannot fetch external avatars without CORS permission.
Managed avatars allow public CORS from any origin. The UI, public CV, and PDF exporter can fetch them without credentials.
The server restricts and validates avatar URLs. This prevents arbitrary URL proxying and limits server-side request forgery (SSRF).
Generation keys and conditional account updates prevent concurrent replacement or deletion from overwriting another request's image.

## Local Evidence

- `apps/server/src/avatar-ingest.ts`
- `apps/server/src/avatar-shared.ts`
- `apps/server/src/avatar-lifecycle.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/avatar.ts`
- `apps/server/src/cors.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
