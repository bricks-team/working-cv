# Protected Dashboard

## Target

Provide the authenticated workspace for editing the browser-decrypted CV document.

## Context

- Dashboard route: [`apps/web/src/routes/dashboard.tsx`](../../apps/web/src/routes/dashboard.tsx).
- Dashboard UI:
  [`apps/web/src/app/(protected)/dashboard/_components`](../../apps/web/src/app/%28protected%29/dashboard/_components).
- Mutations hook:
  [`apps/web/src/hooks/use-encrypted-cv-mutations.ts`](../../apps/web/src/hooks/use-encrypted-cv-mutations.ts).
- Generated Relay artifacts live in `apps/web/src/__generated__`.

## Contract

- The dashboard requires an authenticated session and username before it renders user data.
- `DashboardRoot` owns the dashboard Relay query rendered by the route.
- Child components receive data through Relay fragments or typed props.
- Profile, reorder, add, update, and delete flows create a new encrypted document envelope and
  persist it through `saveEncryptedDocument`.
- A new document receives a generated browser key, an encrypted empty document, IndexedDB key
  storage, and automatic account-recovery setup when the API has a recovery KEK.
- An existing document loads its key from IndexedDB. If that key is absent and account recovery is
  enabled, the dashboard requests the wrapped key from the API, stores it in IndexedDB, and decrypts
  the document in the browser.
- Desktop renders a stable 240px side navigation, optionally collapsed to 56px, beside an independently scrolling content region.
- The dashboard top header is mobile-only; desktop must not duplicate navigation or consume vertical space with a second header.
- Navigation icons use filled variants, remain optically centered, and expose the active route with `aria-current="page"`.
- Navigation hover, pressed, selected, and selected-pressed states use distinct semantic roles with token-backed transitions and reduced-motion behavior.
- Adding or editing a profile link, position, or project opens a dialog. Cancel leaves existing data unchanged; save commits the draft and closes the dialog.
- Closing an editor dialog restores focus to the exact add or edit action that opened it.
- Profile-link drafts remain local until the profile form is submitted; position and project
  dialogs persist their own encrypted updates.
- Publishing sends the readable public projection explicitly; private edits do not update an
  existing public snapshot until the user publishes again.

## Done

- Authenticated users with an unlocked document can edit profile, positions, projects, and
  ordering.
- Errors surface in the route or dialog without losing unrelated edits.
- Desktop navigation and content appear at stable final geometry.
- Route and encryption loading render the dashboard skeleton while session, GraphQL data, or key
  recovery are pending.

## Verification

- Run `yarn workspace @working-cv/web test`.
- Run `yarn workspace @working-cv/web typecheck`.
- Perform dashboard manual QA for create, edit, delete, and reorder flows.
- Verify keyboard open, cancel, save, Escape, and trigger-focus restoration for every editor dialog.
- Verify mobile and desktop navigation at the breakpoint, including the absence of a desktop top header.
- Under a slow-network browser run, verify the loading shell appears before data resolves and the skeleton-to-dashboard transition keeps cumulative layout shift at or below 0.1.
