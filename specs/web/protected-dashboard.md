# Protected Dashboard

## Target

Provide the authenticated workspace for editing profile, position, and project
content.

## Context

- Dashboard page: `apps/web/src/app/(protected)/dashboard/page.tsx`.
- Dashboard UI: `apps/web/src/app/(protected)/dashboard/_components`.
- Mutations hook: `apps/web/src/hooks/use-cv-mutations.ts`.
- Generated Relay artifacts live in `apps/web/src/__generated__`.

## Contract

- The dashboard must require an authenticated session.
- Page-level components own Relay queries.
- Child components receive data through Relay fragments or typed props.
- Reordering, add, update, and delete flows must preserve the CV preview state.
- Desktop renders a stable 240px side navigation, optionally collapsed to 56px, beside an independently scrolling content region.
- The dashboard top header is mobile-only; desktop must not duplicate navigation or consume vertical space with a second header.
- Navigation icons use filled variants, remain optically centered, and expose the active route with `aria-current="page"`.
- Navigation hover, pressed, selected, and selected-pressed states use distinct semantic roles with token-backed transitions and reduced-motion behavior.
- Adding or editing a profile link, position, or project opens a dialog. Cancel leaves existing data unchanged; save commits the draft and closes the dialog.
- Closing an editor dialog restores focus to the exact add or edit action that opened it.
- Profile-link drafts remain local until the profile form is submitted; position and project dialogs keep their existing mutation ownership.

## Done

- Authenticated users can edit profile, positions, projects, and ordering.
- Errors surface in the route or dialog without losing unrelated edits.
- Desktop navigation and content appear at their final geometry without a hydration-driven layout shift.
- Route loading renders the geometry-matched dashboard skeleton while session and GraphQL data are pending; session lookup is deduplicated per request and profile existence comes from the dashboard query.

## Verification

- Run `yarn workspace @working-cv/web test`.
- Run `yarn workspace @working-cv/web typecheck`.
- Perform dashboard manual QA for create, edit, delete, and reorder flows.
- Verify keyboard open, cancel, save, Escape, and trigger-focus restoration for every editor dialog.
- Verify mobile and desktop navigation at the breakpoint, including the absence of a desktop top header.
- Under a slow-network browser run, verify the loading shell appears before data resolves and the skeleton-to-dashboard transition keeps cumulative layout shift at or below 0.1.
