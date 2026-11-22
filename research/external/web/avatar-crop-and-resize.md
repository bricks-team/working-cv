# Avatar crop and resize

- Reviewed: 2026-08-09

### Sources

- [github.com react easy crop](https://github.com/ValentinH/react-easy-crop)
- [github.com pica](https://github.com/nodeca/pica)

### Adopt

- Support pointer, touch, and keyboard adjustment of position and zoom inside a square crop.
- Resize originals to at most 512×512 in the browser and encode WebP before upload.
- Apply the server's 1MB limit to the processed image. The original file size does not determine the R2 storage cost.

### Do Not Adopt

- Do not add rotation, arbitrary ratios, or filters without a profile-image need.
- Use local design tokens rather than library colors or example styles.
- Do not retain original images separately in R2.

### Provenance

- The original review used MIT APIs from react-easy-crop 6.2.3 and pica 10.0.2.
- Example UI and styles are not copied.

### Local Evidence

- `apps/web/src/routes/dashboard/-components/avatar-crop-dialog.tsx`
- `apps/web/src/routes/dashboard/-components/avatar-image.ts`
- `apps/web/src/routes/dashboard/-components/profile-form.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
