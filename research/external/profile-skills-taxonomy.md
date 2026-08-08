# Profile skills taxonomy

- Reviewed: 2026-08-08

### Sources

- [LinkedIn Help — LinkedIn 프로필](https://www.linkedin.com/help/linkedin/answer/a564067?lang=ko-KR)

### Adopt

- Use “보유 기술” instead of the developer-specific “기술 스택”. LinkedIn uses that general Korean label for a profile section that communicates a person's strengths across a broad professional profile.
- Offer locale-specific presets across project management, communication, customer service, analysis, content, marketing, sales, design, research, operations, leadership, presentation, office tools, and software.
- Keep custom entry available so presets guide rather than constrain the user.

### Do Not Adopt

- Do not copy LinkedIn's profile taxonomy, UI, endorsement behavior, limits, source, branding, APIs, or token names.
- Do not present technical frameworks as the default identity of the section.

### Provenance

- LinkedIn Help was reviewed only as evidence for general-purpose Korean information architecture. The localized presets and UI remain independently designed for Working CV. The stored `skills` field remains unchanged for local document compatibility.

### Local Evidence

- `apps/web/src/i18n/constants.ts`
- `apps/web/messages/ko.json`
- `apps/web/messages/en.json`
- `packages/design-system/src/components/badge/badge.tsx`
