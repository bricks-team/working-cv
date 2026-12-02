# CV section order

- Reviewed: 2026-08-22

## Sources

- [JSON Resume schema](https://jsonresume.org/schema)
- [github.com jsonresume theme even](https://github.com/rbardini/jsonresume-theme-even)
- [Europass CV](https://europa.eu/europass/en/create-europass-cv)

## Adopt

- Keep the profile first. After it, public CVs and PDFs follow the owner's order for enabled sections.
- Keep sidebar and output order consistent so editing positions match document positions.

## Do Not Adopt

- Do not copy JSON Resume or Europass field names, markup, or styles.
- Commercial claims about recruiter reading time do not establish section order. Do not use those claims to justify the order.

## Provenance

- JSON Resume defines basics, work, education, skills, and projects in sequence, and its official theme follows that order.
- The default order places education, projects, certifications, papers, and awards after experience. Open source is optional and disabled by default.
- Europass places personal details, work, education, skills, and additional information in sequence. Projects belong to additional information.

## Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/lib/render-cv-pdf.tsx`
- `packages/cv-document/src/index.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-shell-config.ts`
- `apps/web/src/routes/_workspace.dashboard.tsx`
