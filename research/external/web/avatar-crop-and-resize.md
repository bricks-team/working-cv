# Avatar crop and resize

- Reviewed: 2026-08-09

## Sources

- [github.com react easy crop](https://github.com/ValentinH/react-easy-crop)
- [github.com pica](https://github.com/nodeca/pica)

## Adopt

Cropping before upload avoids transferring the original photo when only a small avatar is needed.

## Do Not Adopt

A profile image does not require permanent storage of the original, filters or arbitrary aspect ratios.

## Provenance

- The original review used MIT APIs from react-easy-crop 6.2.3 and pica 10.0.2.
- Example UI and styles are not copied.

## Local Evidence

- `apps/web/src/routes/dashboard/-components/avatar-crop-dialog.tsx`
- `apps/web/src/routes/dashboard/-components/avatar-image.ts`
- `apps/web/src/routes/dashboard/-components/profile-form.tsx`
