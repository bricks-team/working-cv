# CV Rendering

## Target

Render published CV snapshots as a readable public document and keep the shared CV document shape
usable by editing surfaces.

## Context

- Shared CV view: `apps/web/src/components/cv-view.tsx`.
- Public CV route: [`apps/web/src/routes/$username.tsx`](../../apps/web/src/routes/$username.tsx).
- Dashboard editor:
  [`apps/web/src/app/(protected)/dashboard/_components`](../../apps/web/src/app/%28protected%29/dashboard/_components).
- Private model: [`apps/web/src/lib/crypto/cv-document.ts`](../../apps/web/src/lib/crypto/cv-document.ts).
- Public payload parser: [`apps/web/src/lib/public-cv.ts`](../../apps/web/src/lib/public-cv.ts).

## Contract

- Empty optional fields do not create visual noise.
- Dashboard ordering follows `positionOrder` and `projectOrder` in the decrypted document.
- The public snapshot stores the same document shape at the moment the user publishes it.
- External links must render as inspectable links, not hidden client-only state.

## Done

- Public content matches the most recently published snapshot and can differ from later private
  edits until the user publishes again.
- Missing profile, positions, or projects produce intentional empty states.

## Verification

- Run `yarn workspace @working-cv/web test`.
- Manually verify the public username page against the snapshot produced by the publish action.
