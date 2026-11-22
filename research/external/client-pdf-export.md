# Client PDF export

- Reviewed: 2026-10-18

## Sources

- [github.com fetchImage.ts](https://github.com/diegomura/react-pdf/blob/master/packages/layout/src/image/fetchImage.ts)
- [react-pdf.org advanced](https://react-pdf.org/advanced)
- [fontsource.org migrate v5](https://fontsource.org/docs/getting-started/migrate-v5)
- [react-pdf.org fonts](https://react-pdf.org/fonts)
- [github.com pretendard](https://github.com/orioncactus/pretendard)
- [W3C Web Share API](https://www.w3.org/TR/web-share/)

## Adopt

- Generate a client PDF Blob. Load the PDF engine and fonts only after export intent.
- Register Fontsource V5 Japanese, Simplified Chinese, and Traditional Chinese WOFF files, with full Pretendard fallback for Latin and Korean text.
- Register Pretendard for selectable Korean and English text on A4 pages.
- Derive the delta-encoded character map from the compact Pretendard 1.3.9 WOFF.
- On supported iOS and iPadOS devices, wrap the Blob in a File for the operating system share sheet.
- Android Chrome uses Blob URL downloads regardless of native file-sharing support.
- Other unsupported environments use an attached download link. Delay URL revocation until download starts.
- Patch binary-image detection to use `ArrayBuffer.isView()`. Node Buffer also follows this branch without a browser Buffer global.
- Fetch public R2 avatars without credentials and embed them as data URLs.
- Include OAuth avatars only after server collection into R2. If collection fails or the URL remains external, export without that image.

## Do Not Adopt

- Keep local design-system controls rather than renderer download UI.
- Do not depend on runtime external font URLs or capture the document as an image.
- Check `navigator.canShare()` rather than guessing file-sharing support.

## Provenance

- React-pdf 4.9.0 uses MIT licensing. Pretendard 1.3.9 and Fontsource Noto Sans 5.3.1 use SIL Open Font License 1.1.
- The image-detection patch preserves the installed package license. W3C defines sharing and capability checks. Local data and feature detection define layout.

## Local Evidence

- `.yarn/patches/@react-pdf-layout-npm-5.2.0-4074491509.patch`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/lib/export-cv-pdf.test.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-editor.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
- `apps/web/e2e/pdf-export.spec.ts`
- `apps/server/src/avatar-ingest.ts`
- `research/internal/oauth-avatar-r2-ingest.md`
