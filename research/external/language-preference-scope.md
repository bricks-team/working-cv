# Language preference scope

- Reviewed: 2026-08-16

### Sources

- [solved.ac privacy](https://solved.ac/ko/privacy)
- [solved.ac privacy](https://solved.ac/en/privacy)
- [lu.ma privacy policy](https://lu.ma/privacy-policy)

### Adopt

- Use browser language when no explicit account preference exists.
- Persist signed-in language choices on the account and prefer them across devices.
- FAQ and legal document choices use URL search parameters for reload, sharing, and history.
- A temporary language choice affects only that document page. Set the root `lang` attribute to the language of the content and navigation.

### Do Not Adopt

- Do not copy external interfaces, text, code, or URL structures.
- Do not persist document-only choices in account preferences or global cookies.
- Do not guess unsupported languages or add arbitrary defaults below browser preference.

### Provenance

- The review observed public language scope and URL behavior. No source code or brand assets are copied.

### Local Evidence

- `apps/web/src/lib/i18n/locale-strategy.ts`
- `apps/web/src/lib/i18n/language-preference.ts`
- `apps/web/src/lib/i18n/document-language.ts`
- `apps/web/src/components/legal-language-selector.tsx`
- `apps/web/src/routes/dashboard/-components/profile-settings-form.tsx`
- `apps/server/src/language-preference.ts`
