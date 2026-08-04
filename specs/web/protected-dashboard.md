# Protected Dashboard

## Target

Provide the authenticated workspace for editing the browser-decrypted CV document.

## Context

- Dashboard route: [`apps/web/src/routes/dashboard.tsx`](../../apps/web/src/routes/dashboard.tsx).
- Dashboard UI:
  [`apps/web/src/routes/dashboard/-components`](../../apps/web/src/routes/dashboard/-components).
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
- Document initialization passes the exported document key into `saveEncryptedDocument` so the API
  can wrap recovery in the same request when `ACCOUNT_RECOVERY_KEK` is configured.
- An existing document loads its key from IndexedDB. If recovery is available but not yet enabled,
  the dashboard exports that local key and backfills `enableAccountRecovery`, retrying on failure.
- If that key is absent, `recoverAccountKey` unwraps the key on the API and returns the base64
  document key to the authenticated browser. The browser imports that returned key, stores the
  exported key material in IndexedDB, and decrypts the document locally.
- Recovery failure distinguishes unavailable KEK, missing recovery wrapper, and unwrap errors, and
  offers an explicit retry without signing out.
- Desktop renders a stable 240px side navigation, optionally collapsed to 56px, beside an independently scrolling content region.
- The dashboard top header is mobile-only; desktop must not duplicate navigation or consume vertical space with a second header.
- Navigation icons use filled variants, remain optically centered, and expose the active route with `aria-current="page"`.
- The published-profile action opens the public CV in a new browsing context (`target="_blank"` with
  `rel="noopener noreferrer"`).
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
- The encrypted editor renders the dashboard skeleton while it initializes a new document, loads a
  key from IndexedDB, or performs account-key recovery.

## Verification

- Run `yarn workspace @working-cv/web test`.
- Run `yarn workspace @working-cv/web typecheck`.
- Perform dashboard manual QA for create, edit, delete, and reorder flows.
- Verify keyboard open, cancel, save, Escape, and trigger-focus restoration for every editor dialog.
- Verify mobile and desktop navigation at the breakpoint, including the absence of a desktop top header.
- Delay document initialization or account-key recovery and verify that the dashboard skeleton
  remains visible until the encrypted document is unlocked.
