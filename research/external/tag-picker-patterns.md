# Tag Picker Interaction Patterns

- Reviewed: 2026-08-08

### Sources

- [Linear issue labels](https://linear.app/docs/labels)
- [GitHub repository topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics)
- [Vercel Geist input guidance](https://vercel.com/geist/input)
- [Base UI combobox](https://base-ui.com/react/components/combobox)

### Adopt

- Combine filtering, existing-value selection, and custom-value creation in one searchable control.
- Keep selected values inside the field as removable chips instead of separating the values from their input.
- Let Enter select the highlighted suggestion or create the typed value, and keep comma as a fast custom-value delimiter.
- Use a multi-select combobox so keyboard navigation, listbox semantics, focus management, and chip removal remain accessible.

### Do Not Adopt

- Do not copy product source, branding, label colors, APIs, assets, or token names.
- Do not introduce Linear label groups, GitHub topic naming restrictions, or Vercel-specific form copy because resume skills and project tags remain free-form values.
- Do not add a second selection surface, a persistent suggestion grid, or animation to repeated tag entry.

### Provenance

- Linear, GitHub, and Vercel sources are reviewed only as behavioral evidence. The local implementation is independently written with Base UI primitives and repository-owned semantic tokens.
- Base UI is already a repository dependency. Its documented multiple-combobox composition is used through the installed `@base-ui/react` package without copying example styles.

### Local Evidence

- `apps/web/src/routes/dashboard/-components/tag-picker-field.tsx`
- `apps/web/src/routes/dashboard/-components/__tests__/tag-picker-field.test.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx`
- `docs/storybook/stories/components/tag-picker-field.stories.tsx`
