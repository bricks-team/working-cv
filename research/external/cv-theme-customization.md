# CV theme and print appearance

- Reviewed: 2026-10-05

### Sources

- [mobbin.com colors](https://mobbin.com/colors)
- [github.com DESIGN.md](https://github.com/reactive-resume/reactive-resume/blob/main/DESIGN.md)
- [github.com LICENSE](https://github.com/reactive-resume/reactive-resume/blob/main/LICENSE)
- [support.google.com answer](https://support.google.com/docs/answer/10296604?co=GENIE.Platform%3DDesktop&hl=en)
- [support.google.com answer](https://support.google.com/docs/answer/143346?hl=en)
- [www.w3.org contrast minimum.html](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### Adopt

- Keep named presets together with HEX input and a color picker, following Mobbin's public color-exploration principle.
- Separate document colors from application themes. Show text, separators, and tags in document previews and small preset previews.
- Include light and dark choices. Define local colors and preset counts independently.
- Distinguish public background from PDF paper color. PDF previews show only printed elements, following the scope distinction in Google Docs.
- Apply WCAG's 4.5:1 contrast threshold to body and supporting text. Compute relative luminance and correct text colors for user-selected backgrounds.

### Do Not Adopt

- Unavailable Mobbin application screens do not establish verified settings behavior.
- Do not adopt Reactive Resume's multi-panel editor, fonts, templates, branding, or arbitrary CSS.
- Omit PDF circle, dot, and corner decorations under the user's local document-focused decision. Do not generalize it as an external rule.
- Do not weaken text contrast to reproduce another interface.

### Provenance

- The original review used Mobbin's public Colors page, without private screens, paid material, brand colors, or screenshots.
- Reactive Resume's reviewed main-branch design document uses MIT licensing. No code, tokens, templates, or assets are copied.
- Use Google Docs public help only as evidence of behavior. Do not copy its UI text or assets.
- Contrast calculations independently follow WCAG 2.2 SC 1.4.3. These checks do not certify whole-product accessibility.

### Local Evidence

- `DESIGN.md`
- `apps/web/src/routes/dashboard/-components/theme-settings.tsx`
- `apps/web/src/components/cv-theme-preview.tsx`
- `apps/web/src/routes/dashboard/-components/pdf-export-options-modal.tsx`
- `apps/web/src/lib/cv-appearance.ts`
- `apps/web/src/lib/cv-appearance.test.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/lib/export-cv-pdf.test.tsx`
- `packages/cv-document/src/index.ts`
