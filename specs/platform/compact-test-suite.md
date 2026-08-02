# Compact Test Suite

## Goal

Keep the monorepo test suite small and valuable by testing product and platform contracts instead of implementation details, framework behavior, or coverage percentages. Remove production code and dependencies that exist only to support low-value tests.

## Scope

This change covers repository guidance, unit and component tests, the web end-to-end suite, Vitest coverage configuration, and dependency declarations across the monorepo.

It does not change product behavior, public component APIs, GraphQL operations, database migrations, deployment configuration, or the pull request CI job layout.

## Test Priority Model

Tests are evaluated in descending priority:

1. **P0 — required:** authentication, authorization, secret handling, data loss prevention, migrations, and external API or schema contracts.
2. **P1 — retain:** critical user journeys, accessibility and keyboard behavior, complex state transitions, and demonstrated regressions.
3. **P2 — selective:** meaningful boundary cases in pure business logic that are cheaper and clearer to verify below the browser layer.
4. **P3 — omit:** basic rendering, CSS class enumeration, native browser or framework behavior, test-discovery sentinels, and assertions that freeze internal implementation choices.

Every new test must identify the real regression it prevents and use the lowest test layer that can verify that regression. A contract is tested at one layer unless another layer covers a materially different integration risk.

## Workspace Contracts

### Root

`AGENTS.md` owns the priority model and test-authoring rules for every workspace. Root harness tests remain when they protect staged-file handling or workspace boundaries.

### Server

Server tests focus on environment safety, authentication and authorization, GraphQL and schema compatibility, D1 isolation, validation boundaries, and persistence semantics. Repetitive validation examples are expressed as table-driven cases without reducing contract coverage.

### Web

Web unit tests focus on middleware authentication decisions, server proxy headers and cookies, environment parsing, URL sanitization, and Relay response serialization. Tests that only prove route delegation, TSX discovery, or unreachable internal component states are removed.

### UI and Icon

UI tests cover user interaction, accessibility, disabled and error states, complex component transitions, and intentional compatibility exports. Tests for basic children rendering, CSS classes, refs, native prop forwarding, and third-party primitive behavior are removed or collapsed into a representative public contract.

Icon tests retain package exports, accessibility defaults, and shared prop behavior without separately smoke-testing individual SVG implementations.

### End-to-End

The browser suite retains unauthenticated route protection and the authenticated onboarding-to-project-CRUD-to-public-CV journey. The removed home-page theme-control assertion duplicates a product removal rather than protecting a durable workflow.

End-to-end tests remain opt-in verification for authentication, onboarding, dashboard, public CV, locale, and theme changes. This change does not restore the browser or production-build jobs intentionally removed from pull request CI in `e726eee`.

## Planned Cleanup

### Web Tests and Dead Code

- Delete the TSX discovery sentinel, GraphQL route delegation test, and invalid dashboard-section test.
- Remove the home-page theme-control end-to-end assertion.
- Delete `safeJsonParse` and `applyOrder`, which have no production consumers, together with their tests.
- Keep and compact tests for `sanitizeUrl`, `withUniqueKey`, middleware, environment parsing, Relay serialization, server API behavior, and theme configuration.

### UI Tests

- Delete Popover and Tooltip tests that only assert trigger rendering or custom classes.
- Reduce Box, Flex, Grid, Space, and Stack tests to representative composition contracts.
- Reduce Button, Input, Select, Textarea, Dialog, and related form-control tests to accessibility, interaction, disabled or loading behavior, error behavior, and documented compatibility.
- Reduce DayPicker tests to selection, range selection, date constraints, and view transitions.
- Consolidate repeated token scale assertions into table-driven contract checks.

### Server Tests

- Retain environment, routing, schema, D1 safety, GraphQL access, and reorder tests.
- Consolidate repetitive validation inputs without deleting security or persistence boundaries.

## Coverage Policy

Numeric line, branch, function, and statement thresholds are removed because they reward execution volume instead of regression value. The `test:coverage` scripts and `@vitest/coverage-v8` dependencies are removed from server, web, and UI workspaces.

Standard Vitest runs remain required. Reviewers evaluate whether changed behavior has the smallest useful contract test rather than whether an unrelated percentage increased.

## Dependency and Dead-Code Audit

The implementation removes the unused web `@testing-library/user-event` development dependency. `@testing-library/dom` remains explicit where required by Testing Library consumers.

The web workspace declares `server-only` directly because it imports that package. Next.js handles its runtime marker internally, but the version-matched Next.js documentation permits an explicit install for dependency-lint correctness.

Knip findings are interpreted with repository conventions:

- `apps/web/open-next.config.ts` is an OpenNext convention entrypoint and remains.
- Relay files under `src/__generated__` are generated contracts and remain excluded from source cleanup.
- The unresolved `next` reference in the shared Next.js TypeScript preset is supplied by consuming applications and is not a package dependency defect.

After cleanup, Knip must report no unexplained unused files, dependencies, unlisted dependencies, or production exports.

## Documentation Changes

- Add the priority model, lowest-layer rule, and prohibited low-value patterns to root `AGENTS.md`.
- Align server, web, UI, and icon workspace instructions with their retained test contracts.
- Remove mandatory per-component test creation and coverage-percentage instructions from UI guidance.
- Update the quality-gates specification so it describes the current CI layout and importance-based testing policy.

## Verification

Run from the repository root:

1. Targeted tests for each modified workspace.
2. `yarn lint`.
3. `yarn typecheck`.
4. `yarn test`.
5. `yarn verify`.
6. `yarn test:e2e` for the reduced browser suite.
7. `yarn dlx knip --no-progress` and classify only documented convention or generated-code findings.
8. `git diff --check` and a final status review to exclude generated and unrelated files.

## Success Criteria

- P0 and P1 contracts continue to pass.
- Low-value test files and assertions are materially reduced, especially in the UI workspace.
- No production behavior or public API changes.
- Coverage tooling and its unused incentives are removed.
- Dead production utilities and unused dependencies are removed.
- Repository guidance prevents default creation of one test file per implementation file.
- The final dependency audit contains no unexplained actionable finding.
