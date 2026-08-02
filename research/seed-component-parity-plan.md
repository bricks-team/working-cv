# SEED Component Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every public working.cv design-system component use the matching SEED default measurements and state hierarchy without changing public APIs.

**Architecture:** Record exact local-to-SEED differences first, then update component families with a failing regression test before each recipe change. Preserve local primitives and semantic tokens while aligning visual defaults and states.

**Tech Stack:** React, TypeScript, Tailwind CSS v4 semantic tokens, Base UI, Vitest, Playwright.

- Reviewed: 2026-08-02

## Global Constraints

- Retain every existing `@working-cv/design-system` public export and prop contract.
- Use local semantic tokens and class names only; do not copy SEED source, token names, assets, or runtime dependencies.
- Match the corresponding SEED default font size, line height, weight, dimension, padding, gap, radius, border, state treatment, and responsive behavior when a counterpart exists.
- Preserve keyboard behavior, ARIA relationships, focus handling, reduced motion, and Base UI integrations.
- Record primary-source evidence and intentional non-adoptions in `research/seed-component-alignment-review.md`.
- Do not create files under `docs/superpowers/`.
- Run `yarn lint`, `yarn verify`, `yarn test`, and browser checks before opening the PR.

### Sources

- [SEED React components at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/react/src/components)
- [SEED CSS recipes at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/css/recipes)
- Design record: `research/seed-component-parity-design.md`

### Adopt

- Apply SEED default measurements to every local component with a counterpart while retaining local APIs and primitives.

### Do Not Adopt

- Do not copy SEED source, tokens, assets, runtime dependencies, or product flows that do not have a local need.

### Local Evidence

- Public exports: `packages/design-system/src/index.ts`
- Component recipes and tests: `packages/design-system/src/components`
- Local semantic scale: `packages/design-system/tokens/scale.css`

### Provenance

SEED is Apache-2.0. This plan relies on published behavior and measurements as design evidence; all resulting code remains original working.cv code.

---

### Task 1: Record measurements for every public component

**Files:** Modify `research/seed-component-alignment-review.md`; test `scripts/check-research.mjs`.

- [ ] Add a failing test that requires a `Concrete parity measurements` section for every exported component.
- [ ] Run `node --test scripts/check-research.test.mjs` and confirm it fails for the missing section.
- [ ] Add pinned SEED recipe evidence and exact local-to-SEED measurements for Avatar, Badge, Button, Callout, Checkbox, Chip, DatePicker, Dialog, EmptyState, Field, Menu, Popover, RadioGroup, Select, SideNavigation, Skeleton, Snackbar, Spinner, Switch, TextField, Textarea, and Tooltip.
- [ ] Run `yarn quality:research` and commit with `docs(root): record seed parity measurements`.

### Task 2: Align form and selection controls

**Files:** Modify and test `field`, `text-field`, `select`, `date-picker`, `checkbox`, `radio-group`, and `switch` component directories.

- [ ] Write focused failing tests for the audited label, description, error, control size, spacing, focus, disabled, and grouped-option classes.
- [ ] Run the matching design-system Vitest files and confirm the tests fail because the previous recipes remain.
- [ ] Apply the audited recipes without changing public props or Base UI semantics. Field must use a 16px medium label, 14px regular support text, 8px root gap, 10px header gap, 8px footer gap, and 2px inline alignment.
- [ ] Run focused tests and `yarn lint`; commit with `feat(ui): align form controls with seed`.

### Task 3: Align actions, feedback, overlays, navigation, and representation

**Files:** Modify and test `avatar`, `badge`, `button`, `callout`, `chip`, `dialog`, `empty-state`, `menu`, `popover`, `side-navigation`, `skeleton`, `snackbar`, `spinner`, and `tooltip` component directories; modify product consumers only when an audited API or layout needs it.

- [ ] Write one failing regression test per changed component state, including icon-only accessible names, truncation, empty-state action hierarchy, skeleton geometry, snackbar interaction pause, overlay focus behavior, reduced motion, and responsive side navigation.
- [ ] Run the affected Vitest files and confirm each test fails for the former recipe contract.
- [ ] Apply each audited SEED-equivalent recipe using only local tokens and preserve the existing semantic primitive.
- [ ] Run affected tests after each family and `yarn lint`; commit related component groups separately using conventional `ui` or `web` scopes.

### Task 4: Verify surfaces and create the pull request

**Files:** Modify only review findings and the measurement record.

- [ ] Run `yarn verify && yarn test`.
- [ ] Run the repository browser test command and visually verify onboarding, dashboard, public CV, overlays, loading, and dark mode.
- [ ] Review `git diff --check main...HEAD` and record any intentional non-adoptions.
- [ ] Push `feat/seed-component-parity` and create a ready PR against `main` without merging it.
