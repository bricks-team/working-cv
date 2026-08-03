# Profile Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate publication and username management into a dashboard profile settings page and align shared form typography with the requested sizes.

**Architecture:** Add a dashboard-only `DashboardSection` union that includes `settings`, while keeping `CvSection` focused on CV content. Introduce a small `ProfileSettingsForm` for publication and username mutations, remove those responsibilities from `ProfileForm`, and update the shared Field tokens.

**Tech Stack:** React, TanStack Router/Form, Relay mutations, Vitest + Testing Library, Tailwind design tokens, Yarn/Oxlint/Oxfmt.

## Global Constraints

- Use the existing `@working-cv/design-system` components for controls.
- Preserve encrypted CV and username mutation contracts.
- Keep comments in English and only for documented invariants/contracts.
- Run `yarn lint` from the repository root before finishing frontend changes.
- Use feature branch `feat/profile-settings` and Conventional Commit scopes allowed by `AGENTS.md`.

---

### Task 1: Add the dashboard settings section contract

**Files:**

- Modify: `apps/web/src/routes/dashboard.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/dashboard-navigation-content.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/dashboard-edit-panel.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/encrypted-dashboard-editor.tsx`
- Create: `apps/web/src/app/(protected)/dashboard/_components/profile-settings-form.tsx`
- Test: `apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-settings-form.test.tsx`
- Test: `apps/web/src/app/(protected)/dashboard/_components/__tests__/dashboard-edit-panel.test.tsx`

**Interfaces:**

- `DashboardSection = CvSection | "settings"` is used by dashboard search, shell actions, and edit-panel selection.
- `ProfileSettingsFormProps` receives `onPublicationChange`, `onUsernameChange`, `published`, and `username`.
- `ProfileSettingsForm` owns local `isPublished`, `changingUsername`, and username draft state; it calls existing callbacks and leaves state unchanged when a callback returns `false`.

- [ ] **Step 1: Write the failing settings test**

```tsx
it("renders publication and username controls", () => {
  render(
    <ProfileSettingsForm
      onPublicationChange={vi.fn()}
      onUsernameChange={vi.fn()}
      published
      username="alex"
    />,
  );

  expect(screen.getByRole("switch", { name: "publicVisibility" })).toBeChecked();
  expect(screen.getByRole("textbox", { name: "username" })).toHaveValue("alex");
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `yarn vitest run apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-settings-form.test.tsx`

Expected: FAIL because `ProfileSettingsForm` does not exist yet.

- [ ] **Step 3: Implement the settings section and form**

Create `ProfileSettingsForm` using the existing visibility block and username field behavior from `ProfileForm`. Extend dashboard routing/search and component props with `DashboardSection`; make the user-menu callback navigate to `settings`; select the settings form from `DashboardEditPanel`; keep settings out of the CV edit button type and visible section action list.

- [ ] **Step 4: Run focused settings and panel tests**

Run: `yarn vitest run apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-settings-form.test.tsx apps/web/src/app/(protected)/dashboard/_components/__tests__/dashboard-edit-panel.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit the dashboard settings slice**

```bash
git add apps/web/src/routes/dashboard.tsx apps/web/src/app/'(protected)'/dashboard/_components
git commit -m "feat(web): add profile settings section"
```

### Task 2: Remove publication and username controls from profile editing

**Files:**

- Modify: `apps/web/src/app/(protected)/dashboard/_components/profile-form.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-form.test.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/dashboard-edit-panel.tsx`

**Interfaces:**

- `ProfileFormProps` no longer includes publication or username callbacks/state.
- `DashboardEditPanel` passes those callbacks only to `ProfileSettingsForm`.

- [ ] **Step 1: Write the failing profile separation test**

```tsx
it("keeps publication and username controls out of profile editing", () => {
  render(<ProfileForm initial={{ displayName: "Alex" }} onSave={vi.fn()} />);

  expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "username" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "displayName" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the focused profile test and verify it fails**

Run: `yarn vitest run apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-form.test.tsx`

Expected: FAIL because the current form still renders the publication and username block.

- [ ] **Step 3: Remove the block and its border/gap**

Delete the publication/username state, callbacks, fields, and top border wrapper from `ProfileForm`. Start the form's main field stack without the former `gap="x5"` separation block, preserving profile save serialization and link/skill behavior.

- [ ] **Step 4: Run the focused profile test**

Run: `yarn vitest run apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-form.test.tsx`

Expected: PASS, including existing link, skill, busy-state, and serialization assertions.

- [ ] **Step 5: Commit the profile editor cleanup**

```bash
git add apps/web/src/app/'(protected)'/dashboard/_components/profile-form.tsx apps/web/src/app/'(protected)'/dashboard/_components/__tests__/profile-form.test.tsx
git commit -m "refactor(web): separate profile settings from editor"
```

### Task 3: Align shared Field typography

**Files:**

- Modify: `packages/design-system/src/components/field/field.tsx`
- Modify: `packages/design-system/src/components/field/field.test.tsx`

**Interfaces:**

- `Field.Label` renders `text-body-small font-medium`.
- `Field.Description` and `Field.Error` render `text-caption font-normal`.

- [ ] **Step 1: Update the failing style assertions**

Change the field test expectations from `text-body` to `text-body-small` for labels and from `text-body-small` to `text-caption` for descriptions/errors.

- [ ] **Step 2: Run the focused design-system test and verify it fails**

Run: `yarn vitest run packages/design-system/src/components/field/field.test.tsx`

Expected: FAIL against the current classes.

- [ ] **Step 3: Implement the token changes**

Update only the default class strings in `field.tsx`, keeping field semantics and layout unchanged.

- [ ] **Step 4: Run the focused design-system test**

Run: `yarn vitest run packages/design-system/src/components/field/field.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit the typography change**

```bash
git add packages/design-system/src/components/field/field.tsx packages/design-system/src/components/field/field.test.tsx
git commit -m "fix(ui): tune field label and description typography"
```

### Task 4: Run full validation and publish

**Files:**

- Modify: localized message files only if new settings copy is required by existing message keys.

- [ ] **Step 1: Run the web and design-system tests**

Run: `yarn test`

Expected: all workspace tests pass.

- [ ] **Step 2: Run lint and typecheck**

Run: `yarn lint && yarn typecheck`

Expected: both commands exit 0 with no formatter or type errors.

- [ ] **Step 3: Review scope and commit status**

Run: `git status --short --branch` and `git diff origin/main...HEAD --stat`.

Expected: only profile settings, profile form, field typography, tests, and implementation documents are present.

- [ ] **Step 4: Push the feature branch and create the PR**

Run: `git push -u origin feat/profile-settings`, then create a PR targeting `main` with a body describing the separate settings page, profile cleanup, typography changes, and validation commands.

- [ ] **Step 5: Squash merge the PR**

After required checks are green, merge with GitHub's squash merge option and confirm the PR is merged.
