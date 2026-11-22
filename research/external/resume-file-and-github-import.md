# Resume files and GitHub import

- Reviewed: 2026-08-15

### Sources

- [mozilla.github.io examples](https://mozilla.github.io/pdf.js/examples/)
- [github.com fflate](https://github.com/101arrowz/fflate)
- [docs.github.com repos](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user)
- [docs.github.com rate limits for the rest api](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

### Adopt

- Read PDF and DOCX originals only in the browser. Never upload or store their source files.
- Let users review and select recognized profile, experience, education, certification, and project entries before saving.
- Recognition is provisional. Exclude entries with unreliable required fields or dates and explain the omission.
- Query GitHub public user repositories without authentication, login linking, access tokens, or private-repository permissions.
- Default to non-fork public repositories. Save only selected names, descriptions, URLs, languages, and topics as projects.
- Identify rate-limit responses for unauthenticated IPs. Do not retry those requests automatically.

### Do Not Adopt

- Do not scrape LinkedIn or add extensions or archive imports.
- Do not reproduce PDF or DOCX visual layouts, images, or tables.
- Do not query private repositories, organization membership, or account emails.

### Provenance

- PDF.js official examples establish browser API use only.
- fflate extracts bounded document XML from DOCX archives, without reproducing Office layouts.
- GitHub official APIs establish unauthenticated public access and IP limits.
- Use public contracts and distributed package code without copying external documentation or implementations.

### Local Evidence

- `apps/web/src/lib/profile-import.ts`
- `apps/web/src/lib/github-repositories.ts`
- `apps/web/src/routes/dashboard/-components/resume-file-import.tsx`
- `apps/web/src/routes/dashboard/-components/github-project-import.tsx`
