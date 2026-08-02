# CV Rendering

## Target

Render CV content consistently between public read-only pages and authenticated
editing previews.

## Context

- Shared CV view: `apps/web/src/components/cv-view.tsx`.
- Public CV route: `apps/web/src/app/(public)/[username]/page.tsx`.
- Dashboard editor: `apps/web/src/app/(protected)/dashboard/_components`.
- CV data comes from GraphQL `Cv`, `Profile`, `Position`, and `Project` types.

## Contract

- Empty optional fields should not create visual noise.
- Ordered positions and projects must match the order stored on the profile.
- External links must render as inspectable links, not hidden client-only state.

## Done

- The same saved CV content appears in public and dashboard contexts.
- Missing profile, positions, or projects produce intentional empty states.

## Verification

- Run `yarn workspace @working-cv/web test`.
- Manually compare dashboard preview and public username page for the same user.
