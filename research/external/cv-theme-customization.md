# CV theme and print appearance

- Reviewed: 2026-10-05

## Sources

- [mobbin.com colors](https://mobbin.com/colors)
- [github.com DESIGN.md](https://github.com/reactive-resume/reactive-resume/blob/main/DESIGN.md)
- [github.com LICENSE](https://github.com/reactive-resume/reactive-resume/blob/main/LICENSE)
- [support.google.com answer](https://support.google.com/docs/answer/10296604?co=GENIE.Platform%3DDesktop&hl=en)
- [support.google.com answer](https://support.google.com/docs/answer/143346?hl=en)
- [www.w3.org contrast minimum.html](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Adopt

Document colors express the owner's choices. Application chrome and printed paper have different contrast requirements.

## Do Not Adopt

Unavailable Mobbin screens are not evidence. Omitting PDF ornament is a local choice, not an external rule.

## Provenance

- The original review used Mobbin's public Colors page, without private screens, paid material, brand colors, or screenshots.
- Reactive Resume's reviewed main-branch design document uses MIT licensing. No code, tokens, templates, or assets are copied.
- Use Google Docs public help only as evidence of behavior. Do not copy its UI text or assets.
- Contrast calculations independently follow WCAG 2.2 SC 1.4.3. These checks do not certify whole-product accessibility.

## Local Evidence

- `apps/web/src/routes/dashboard/-components/theme-settings.tsx`
- `apps/web/src/components/cv-theme-preview.tsx`
- `apps/web/src/routes/dashboard/-components/pdf-export-options-modal.tsx`
- `apps/web/src/lib/cv-appearance.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `packages/cv-document/src/index.ts`
