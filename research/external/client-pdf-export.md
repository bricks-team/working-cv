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

Local fonts make exported text selectable without depending on a third-party font server during export.

## Do Not Adopt

Image capture loses selectable text. File sharing depends on the browser's capability for the actual file.

## Provenance

- React-pdf 4.9.0 uses MIT licensing. Pretendard 1.3.9 and Fontsource Noto Sans 5.3.1 use SIL Open Font License 1.1.
- The image-detection patch preserves the installed package license. W3C defines sharing and capability checks. Local data and feature detection define layout.

## Local Evidence

- `patches/@react-pdf%2Flayout@5.2.0.patch`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-editor.tsx`
- `apps/server/src/avatar-ingest.ts`
- `research/internal/oauth-avatar-r2-ingest.md`
