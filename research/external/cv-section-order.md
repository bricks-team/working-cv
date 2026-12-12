# CV section order

- Reviewed: 2026-08-22

## Sources

- [JSON Resume schema](https://jsonresume.org/schema)
- [github.com jsonresume theme even](https://github.com/rbardini/jsonresume-theme-even)
- [Europass CV](https://europa.eu/europass/en/create-europass-cv)

## Adopt

Matching editor and publication order lets authors predict the result without a second ordering step.

## Do Not Adopt

Recruiter reading-time claims do not establish a universal section order. The review excludes third-party markup, styles and schema names.

## Provenance

- JSON Resume defines basics, work, education, skills, and projects in sequence, and its official theme follows that order.
- Europass places personal details, work, education, skills, and additional information in sequence. Projects belong to additional information.

## Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/lib/render-cv-pdf.tsx`
- `packages/cv-document/src/index.ts`
- `apps/web/src/routes/dashboard/-components/dashboard-shell-config.ts`
- `apps/web/src/routes/_workspace.dashboard.tsx`
