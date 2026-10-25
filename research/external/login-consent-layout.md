# Login consent layout

- Reviewed: 2026-09-21

### Sources

- [IBM Carbon Checkbox](https://carbondesignsystem.com/components/checkbox/usage/)
- [GOV.UK Checkboxes](https://design-system.service.gov.uk/components/checkboxes/)

### Adopt

- Align checkboxes to the top of multiline labels, following Carbon's long-label principle.
- Keep labels clickable and consent unchecked by default, following GOV.UK.
- Separate consent and the next action with spacing.

### Do Not Adopt

- Use local tokens rather than external fonts, colors, or checkbox sizes.
- Do not replace explicit consent with the login action or omit terms.

### Provenance

- Official documentation establishes behavior and layout only. No external code or images are copied.

### Local Evidence

- `apps/web/src/routes/login/-components/auth-forms.tsx`
- `apps/web/src/routes/login/-components/auth-forms.test.tsx`
