# CV section order

- Reviewed: 2026-08-22

### Sources

- [JSON Resume schema](https://jsonresume.org/schema)
- [github.com jsonresume theme even](https://github.com/rbardini/jsonresume-theme-even)
- [Europass CV](https://europa.eu/europass/en/create-europass-cv)

### Adopt

- Public CVs and PDFs render profile, experience, education, projects, and certifications in that order.
- Keep sidebar and output order consistent so editing positions match document positions.

### Do Not Adopt

- Do not copy JSON Resume or Europass field names, markup, or styles.
- Do not justify section order with commercial claims about recruiter reading time; those claims do not establish section ordering.

### Provenance

- JSON Resume defines basics, work, education, skills, and projects in sequence, and its official theme follows that order.
- This product has no skills section and places education, projects, and certifications after experience.
- Europass places personal details, work, education, skills, and additional information in sequence. Projects belong to additional information.

### Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-shell-config.ts`
- `apps/web/src/routes/_workspace.dashboard.tsx`
