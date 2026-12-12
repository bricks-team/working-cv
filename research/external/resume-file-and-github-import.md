# Resume files and GitHub import

- Reviewed: 2026-08-15

## Sources

- [mozilla.github.io examples](https://mozilla.github.io/pdf.js/examples/)
- [github.com fflate](https://github.com/101arrowz/fflate)
- [docs.github.com repos](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user)
- [docs.github.com rate limits for the rest api](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

## Adopt

Local parsing keeps originals private. Extracted entries are suggestions, not verified employment history.

## Do Not Adopt

The import excludes private repositories, account emails, organization membership, LinkedIn scraping and visual layout reproduction.

## Provenance

- PDF.js official examples establish browser API use only.
- fflate extracts bounded document XML from DOCX archives, without reproducing Office layouts.
- GitHub official APIs establish unauthenticated public access and IP limits.
- Use public contracts and distributed package code without copying external documentation or implementations.

## Local Evidence

- `apps/web/src/lib/profile-import.ts`
- `apps/web/src/lib/github-repositories.ts`
- `apps/web/src/routes/dashboard/-components/resume-file-import.tsx`
- `apps/web/src/routes/dashboard/-components/github-project-import.tsx`
