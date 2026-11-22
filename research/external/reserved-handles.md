# Reserved usernames

- Reviewed: 2026-08-10

### Sources

- [Interbrand Best Global Brands 2025](https://interbrand.com/best-global-brands/)

### Adopt

- Protect product routes, operational names, and normalized representative names from Interbrand Best Global Brands 2025.
- Server validation accepts only lowercase ASCII letters, digits, hyphens, and underscores. It rejects mixed scripts, fullwidth characters, and visually similar Unicode characters.
- Server validation remains authoritative regardless of immediate web feedback.

### Do Not Adopt

- Do not automate trademark ownership decisions or brand-account issuance.
- Do not collect unlimited company names, use private lists, or permit mixed scripts through normalization alone.

### Provenance

- The public 2025 ranking provides a reproducible well-known-brand criterion.
- Code stores representative handles with spaces, punctuation, and diacritics removed. Inclusion does not imply Interbrand endorsement.

### Local Evidence

- `packages/username/src/index.ts`
- `apps/server/src/auth.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/web/src/lib/forms/validators.ts`
