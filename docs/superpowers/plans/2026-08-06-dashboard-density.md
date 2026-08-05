# Dashboard Density Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a compact 32px dashboard side navigation and one-level, divider-based editor surfaces across profile, experience, project, and profile-settings sections.

**Architecture:** Shared navigation geometry remains owned by `SideNavigation`; dashboard-only composition owns wordmark, profile, flat lists, empty states, and loading parity. Existing dimension and control tokens provide every revised size, while the outer editor panel remains the sole card boundary.

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4 theme utilities, Vitest, Testing Library, yarn workspaces

## Global Constraints

- Keep the expanded navigation width at 240px and the collapsed rail at 56px.
- Use a 32px navigation row and hit area, with 20px item icons and a 28px avatar.
- Keep the existing outer dashboard editor panel as the single card boundary.
- Do not change server state, GraphQL, form submission, sorting, deletion, dialogs, or navigation behavior.
- Preserve focus visibility, `aria-current`, keyboard operation, and collapsed-state semantics.
- Preserve the in-progress dark-theme border-token changes.
- Use existing dimension and control-height tokens instead of unexplained pixel values.
- Keep public CV, login, and onboarding layouts unchanged.

---

## File map

- `packages/design-system/tokens/dark.css`: preserve stronger dark-theme surface-divider roles.
- `packages/design-system/tokens/tokens.test.ts`: protect the dark-theme token mapping.
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`: own 32px item and trigger geometry plus compact header spacing.
- `packages/design-system/src/components/side-navigation/side-navigation.test.tsx`: protect shared geometry and collapsed alignment.
- `packages/design-system/src/components/avatar/avatar.tsx`: expose a token-backed 28px avatar size.
- `packages/design-system/src/components/avatar/avatar.test.tsx`: protect the new public size option.
- `apps/web/src/routes/dashboard/-components/dashboard-shell.tsx`: compact wordmark/header composition for desktop and mobile navigation.
- `apps/web/src/routes/dashboard/-components/dashboard-navigation-content.tsx`: compact the user row and avatar.
- `apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx`: mirror loaded navigation and flat panel surfaces.
- `apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx`: mirror tokenized navigation and flat empty-state dimensions.
- `apps/web/src/routes/dashboard/-components/list-section-editor.tsx`: render experience and project entries as divider-only rows.
- `apps/web/src/routes/dashboard/-components/profile-form.tsx`: flatten the profile-link collection.
- `apps/web/src/routes/dashboard/-components/profile-settings-form.tsx`: align settings section spacing.
- Dashboard component tests: protect meaningful geometry, behavior, and loading parity.

### Task 1: Preserve dark-theme divider hierarchy

**Files:**

- Modify: `packages/design-system/tokens/dark.css`
- Test: `packages/design-system/tokens/tokens.test.ts`

**Interfaces:**

- Consumes: semantic stroke roles from `semantic.css`.
- Produces: theme-aware neutral, muted, control, and strong strokes used by the flatter editor layout.

- [ ] **Step 1: Verify the focused token contract**

Run:

```bash
yarn workspace @working-cv/design-system test tokens/tokens.test.ts
```

Expected: PASS, including `keeps dark surfaces and borders on distinct steps`.

- [ ] **Step 2: Inspect the scoped diff**

Run:

```bash
git diff --check -- packages/design-system/tokens/dark.css packages/design-system/tokens/tokens.test.ts
git diff -- packages/design-system/tokens/dark.css packages/design-system/tokens/tokens.test.ts
```

Expected: only the four intended dark stroke roles and their explicit assertions differ.

- [ ] **Step 3: Commit the token contract**

```bash
git add packages/design-system/tokens/dark.css packages/design-system/tokens/tokens.test.ts
git commit -m "fix(ui): strengthen dark surface dividers"
```

### Task 2: Compact shared side-navigation geometry

**Files:**

- Modify: `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- Test: `packages/design-system/src/components/side-navigation/side-navigation.test.tsx`
- Modify: `packages/design-system/src/components/avatar/avatar.tsx`
- Test: `packages/design-system/src/components/avatar/avatar.test.tsx`

**Interfaces:**

- Consumes: `--control-height-small` (32px), `--dimension-2` (8px), and existing navigation width/radius tokens.
- Produces: 32px `SideNavigation.Item` and `SideNavigation.Trigger` geometry plus `AvatarSize = "24" | "28" | "32" | "36" | "40"`.

- [ ] **Step 1: Write the failing geometry assertions**

Require `h-control-height-small` on items and `size-control-height-small` on the trigger. Rename the collapsed-rail test for 32px geometry, require collapsed content/footer `px-dimension-3`, and retain the prefix and centered-trigger alignment assertions. Add an avatar test rendering `<Avatar size="28">HL</Avatar>` and asserting inline height and width are `var(--dimension-7)`.

- [ ] **Step 2: Run the focused test and verify failure**

```bash
yarn workspace @working-cv/design-system test src/components/side-navigation/side-navigation.test.tsx src/components/avatar/avatar.test.tsx
```

Expected: FAIL because the implementation still uses 36px geometry and a 10px collapsed inset.

- [ ] **Step 3: Implement compact geometry**

In `side-navigation.tsx`:

- use `min-h-control-height-xxlarge` (48px) for the collapsed header minimum;
- use `size-control-height-small` for the trigger at `top-2 right-2`;
- use `h-control-height-small` for items;
- use collapsed `px-dimension-3`, centering a 32px item inside the 56px rail;
- retain 20px icons, 8px icon inset, transitions, focus rings, and state styles.

In `avatar.tsx`, add `"28"` to `AvatarSize` and map it to `var(--dimension-7)` without changing the default size.

- [ ] **Step 4: Run the focused test**

```bash
yarn workspace @working-cv/design-system test src/components/side-navigation/side-navigation.test.tsx src/components/avatar/avatar.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/design-system/src/components/side-navigation/side-navigation.tsx packages/design-system/src/components/side-navigation/side-navigation.test.tsx packages/design-system/src/components/avatar/avatar.tsx packages/design-system/src/components/avatar/avatar.test.tsx
git commit -m "feat(ui): compact side navigation geometry"
```

### Task 3: Compact dashboard navigation composition and skeleton

**Files:**

- Modify: `apps/web/src/routes/dashboard/-components/dashboard-shell.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/dashboard-navigation-content.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx`
- Test: `apps/web/src/routes/dashboard/-components/__tests__/dashboard-shell.test.tsx`
- Test: `apps/web/src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx`

**Interfaces:**

- Consumes: compact shared navigation geometry from Task 2 and existing `Avatar size="28"` support.
- Produces: matching loaded, mobile-drawer, and loading navigation layouts without changing `DashboardShellProps`.

- [ ] **Step 1: Write failing parity assertions**

Assert that the account trigger uses `h-control-height-small`, its avatar has 28px geometry, skeleton item rows use `h-control-height-small`, no 36px skeleton item remains, and the profile skeleton uses `size-dimension-7`.

- [ ] **Step 2: Run focused tests and verify failure**

```bash
yarn workspace @working-cv/web test src/routes/dashboard/-components/__tests__/dashboard-shell.test.tsx src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx
```

Expected: FAIL on the legacy navigation measurements.

- [ ] **Step 3: Compact the loaded composition**

Use 32px wordmark/profile rows, an 8px wordmark-to-profile gap, a 28px avatar, and compact desktop/mobile navigation controls. Keep the wordmark at 12px visual height and keep the mobile top bar, drawer width, inert behavior, labels, and menu behavior unchanged.

- [ ] **Step 4: Mirror geometry in the skeleton**

Use the same 32px rows, 28px avatar, 8px header gap, and compact trigger/item bones. Preserve section selection and skeleton counts.

- [ ] **Step 5: Run focused tests**

```bash
yarn workspace @working-cv/web test src/routes/dashboard/-components/__tests__/dashboard-shell.test.tsx src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/routes/dashboard/-components/dashboard-shell.tsx apps/web/src/routes/dashboard/-components/dashboard-navigation-content.tsx apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx apps/web/src/routes/dashboard/-components/__tests__/dashboard-shell.test.tsx apps/web/src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx
git commit -m "feat(web): compact dashboard navigation"
```

### Task 4: Flatten dashboard editor collections

**Files:**

- Modify: `apps/web/src/routes/dashboard/-components/list-section-editor.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/profile-form.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/profile-settings-form.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx`
- Modify: `apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx`
- Test: `apps/web/src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx`

**Interfaces:**

- Consumes: outer panel boundary from `DashboardShell` and existing list/form callbacks.
- Produces: divider-only position, project, and profile-link rows plus flat dashboard empty states; public props remain unchanged.

- [ ] **Step 1: Write failing flat-surface parity assertions**

Require list and link skeletons to contain no nested neutral-background collection, locate link rows by their divider structure, and require the dashboard empty skeleton to omit dashed-border and rounded-card styling.

- [ ] **Step 2: Run the skeleton test and verify failure**

```bash
yarn workspace @working-cv/web test src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx
```

Expected: FAIL because list, link, and empty skeletons still render nested cards.

- [ ] **Step 3: Flatten experience and project lists**

Remove the nested rounded/bordered/neutral `Box` while retaining `SortableList`, row dividers, hover/pressed states, actions, and drag behavior. Override dashboard `EmptyState` with `rounded-none border-0 bg-transparent px-0`.

- [ ] **Step 4: Flatten profile links and align settings**

Remove the nested card wrapper around profile links while keeping their section and row dividers. In settings, use `p-dimension-5` and apply the same top-divider/spacing rhythm between publication and username sections.

- [ ] **Step 5: Flatten matching skeleton surfaces**

Remove nested card wrappers from list/link skeletons and card treatment from `EmptyListSkeleton`, retaining row/section dividers and content spacing.

- [ ] **Step 6: Run focused editor tests**

```bash
yarn workspace @working-cv/web test src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx src/routes/dashboard/-components/__tests__/list-section-editor.test.tsx src/routes/dashboard/-components/__tests__/profile-form.test.tsx src/routes/dashboard/-components/__tests__/profile-settings-form.test.tsx
```

Expected: PASS with editing, focus restoration, settings mutations, and loading parity unchanged.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/routes/dashboard/-components/list-section-editor.tsx apps/web/src/routes/dashboard/-components/profile-form.tsx apps/web/src/routes/dashboard/-components/profile-settings-form.tsx apps/web/src/routes/dashboard/-components/dashboard-skeleton.tsx apps/web/src/routes/dashboard/-components/dashboard-skeleton-primitives.tsx apps/web/src/routes/dashboard/-components/__tests__/dashboard-skeleton.test.tsx
git commit -m "feat(web): flatten dashboard editor surfaces"
```

### Task 5: Verify and publish

**Files:**

- Verify: all files committed in Tasks 1–4

**Interfaces:**

- Consumes: complete branch implementation.
- Produces: a verified pull request ready for squash merge.

- [ ] **Step 1: Run frontend lint**

```bash
yarn lint
```

Expected: PASS with no Oxlint or Oxfmt issues.

- [ ] **Step 2: Run package tests and typechecks**

```bash
yarn workspace @working-cv/design-system test
yarn workspace @working-cv/web test
yarn workspace @working-cv/design-system typecheck
yarn workspace @working-cv/web typecheck
```

Expected: all commands PASS.

- [ ] **Step 3: Run dashboard end-to-end coverage**

```bash
yarn test:e2e apps/web/e2e/dashboard-skeleton-parity.spec.ts
```

Expected: PASS. If browser or service dependencies are unavailable, record the exact blocker in the pull request.

- [ ] **Step 4: Confirm a clean scoped branch**

```bash
git status --short
git diff --check origin/main...HEAD
git log --oneline origin/main..HEAD
```

Expected: clean worktree, no whitespace errors, and only scoped commits.

- [ ] **Step 5: Push and open the pull request**

```bash
git push -u origin feat/dashboard-density
gh pr create --base main --head feat/dashboard-density --title "feat(web): refine dashboard density" --body-file /tmp/working-cv-dashboard-density-pr.md
```

The PR body summarizes compact navigation, flat editor surfaces, preserved dark hierarchy, and exact verification commands.

- [ ] **Step 6: Wait for checks and squash merge**

```bash
gh pr checks --watch
gh pr merge --squash --delete-branch
```

Expected: required checks pass and GitHub reports the pull request merged.
