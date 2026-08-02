# Repository Modernization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the custom web i18n layer with Paraglide JS, remove inactive framework and compatibility artifacts, organize research evidence, align every document with the current architecture, and publish a verified pull request.

**Architecture:** Paraglide generates typed message functions and resolves locale from its cookie, browser preference, then English. The Vite/TanStack Router web app uses absolute post-authentication callbacks to the web origin while OAuth providers return to the standalone API. Repository contracts and research validators describe only the active encrypted-document architecture.

**Tech Stack:** Yarn 4, React 19, Vite 8, TanStack Router, Paraglide JS, Relay, Better Auth, Vitest, Playwright, Cloudflare Workers, Oxfmt, Oxlint

## Global Constraints

- Browser paths remain locale-neutral, including `/dashboard` and `/login`.
- English is the base locale and Korean is supported.
- Remove `NEXT_LOCALE` and use Paraglide's default locale cookie.
- The document title is declared once as `working.cv` in `apps/web/index.html`.
- The production OAuth provider callback is `https://api.working.cv/api/auth/callback/google`.
- The production post-authentication callback is `https://www.working.cv/dashboard`.
- Keep product content that names Next.js as a user-selectable skill; remove only repository framework dependencies, configuration, generated artifacts, and stale documentation.
- Documentation states current contracts directly and does not preserve transition narratives.
- Follow repository Git, formatting, Relay generation, test-selection, and commit-message rules.

---

### Task 1: Paraglide Compiler and Runtime Contract

**Files:**

- Create: `apps/web/project.inlang/settings.json`
- Create: `apps/web/src/paraglide/` through the Paraglide compiler
- Create: `apps/web/src/i18n/constants.ts`
- Modify: `apps/web/messages/en.json`
- Modify: `apps/web/messages/ko.json`
- Modify: `apps/web/package.json`
- Modify: `apps/web/vite.config.ts`
- Modify: `apps/web/tsconfig.json`
- Modify: `yarn.lock`
- Replace: `apps/web/src/lib/i18n/__tests__/locale.test.ts`
- Delete: `apps/web/src/i18n/routing.ts`
- Delete: `apps/web/src/lib/i18n/index.tsx`
- Delete: `apps/web/src/lib/i18n/locale.ts`
- Delete: `apps/web/src/lib/i18n/messages.ts`

**Interfaces:**

- Produces: generated `m` message functions from `~/paraglide/messages.js`
- Produces: `getLocale()` and `setLocale()` from `~/paraglide/runtime.js`
- Produces: typed `skillCandidates` and `projectTagCandidates` constants
- Consumes: the existing English and Korean user-facing copy

- [ ] **Step 1: Write failing runtime contract tests**

Replace the custom translator tests with tests that import generated message and runtime modules, verify a parameterized message in both locales, and verify supported locale metadata. The test must fail because the generated modules do not exist yet. Keep rich React rendering tests at their component boundaries rather than testing Paraglide internals.

- [ ] **Step 2: Run the focused test and confirm the expected missing-module failure**

Run: `yarn workspace @working-cv/web vitest run src/lib/i18n/__tests__/locale.test.ts`

Expected: FAIL because `~/paraglide/messages.js` and `~/paraglide/runtime.js` are unavailable.

- [ ] **Step 3: Install and configure Paraglide**

Add `@inlang/paraglide-js` to the web workspace and configure the Vite plugin with:

```ts
paraglideVitePlugin({
  project: "./project.inlang",
  outdir: "./src/paraglide",
  strategy: ["cookie", "preferredLanguage", "baseLocale"],
});
```

Configure the inlang project for `en` and `ko`, with `en` as the base locale. Flatten message identifiers into stable snake_case functions such as `home_title`, `auth_error`, and `accessibility_drag_over`. Convert `{position}` parameters to typed Paraglide parameters. Convert the home tagline and login legal sentence to Paraglide markup messages.

- [ ] **Step 4: Separate non-translatable suggestion data**

Move the skill and project-tag arrays to `apps/web/src/i18n/constants.ts`:

```ts
export const skillCandidates = [
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Java",
  "Spring Boot",
  "SQL",
  "PostgreSQL",
  "AWS",
  "Docker",
  "Git",
  "GraphQL",
] as const;
export const projectTagCandidates = [
  "React",
  "TypeScript",
  "Open source",
  "Accessibility",
] as const;
```

- [ ] **Step 5: Generate messages and remove the custom runtime**

Run the Paraglide compiler through the workspace script or Vite integration, include generated output according to the official integration contract, and delete the custom provider, locale parser, cookie writer, and translator.

- [ ] **Step 6: Run focused tests and type checking**

Run:

```bash
yarn workspace @working-cv/web vitest run src/lib/i18n/__tests__/locale.test.ts
yarn workspace @working-cv/web typecheck
```

Expected: PASS with generated messages and typed locale values.

- [ ] **Step 7: Commit**

```bash
git add apps/web yarn.lock
git commit -m "refactor(web): adopt paraglide messages"
```

---

### Task 2: Component Migration, Document Metadata, and Authentication Redirect

**Files:**

- Modify: every `apps/web/src/**/*.tsx` and `apps/web/src/**/*.ts` consumer of `~/lib/i18n`
- Modify: affected component tests under `apps/web/src/**/__tests__/**`
- Modify: `apps/web/src/routes/__root.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/auth-forms.tsx`
- Modify: `apps/web/src/app/(protected)/dashboard/_components/__tests__/auth-forms.test.tsx`
- Verify: `apps/web/index.html`

**Interfaces:**

- Consumes: Task 1 generated `m`, `getLocale()`, and suggestion constants
- Produces: direct typed message calls in every component and hook
- Produces: `getPostAuthCallbackURL(): string` or an equivalent focused helper that returns an absolute `/dashboard` URL from `window.location.origin`

- [ ] **Step 1: Write the failing post-authentication callback test**

Update the AuthForms behavior test so a Google click must call Better Auth with:

```ts
expect(signInSocial).toHaveBeenCalledWith(
  expect.objectContaining({
    provider: "google",
    callbackURL: "https://www.working.cv/dashboard",
  }),
);
```

Set the jsdom URL explicitly to `https://www.working.cv/login`. Confirm the test fails because the implementation sends `/dashboard`.

- [ ] **Step 2: Run the focused test and confirm the relative-URL failure**

Run: `yarn workspace @working-cv/web vitest run src/app/\(protected\)/dashboard/_components/__tests__/auth-forms.test.tsx`

Expected: FAIL showing `/dashboard` instead of the absolute web URL.

- [ ] **Step 3: Migrate component message calls**

Replace namespace translators with direct generated functions. Map dynamic label selections to function references instead of string keys:

```ts
const providers = [{ id: "google", Icon: LogoGoogle, label: m.auth_continue_with_google }] as const;
```

Use Paraglide markup callbacks for `home_tagline` and `login_terms`. Replace `useLocale()` in legal routes with `getLocale()`. Use the typed constants from Task 1 for suggestion lists.

- [ ] **Step 4: Simplify the root route**

Remove the i18n provider and title mutation. Synchronize only the language attribute from Paraglide:

```ts
useEffect(() => {
  document.documentElement.lang = getLocale();
}, []);
```

Keep `apps/web/index.html` as the single `working.cv` title declaration.

- [ ] **Step 5: Implement the absolute post-authentication callback**

Build the callback from the web document origin:

```ts
const callbackURL = new URL("/dashboard", window.location.origin).toString();
```

Pass that value to every social sign-in request. Keep the provider callback under the API base URL; do not route `/api/auth/callback/*` through the web worker.

- [ ] **Step 6: Verify component behavior**

Run:

```bash
yarn workspace @working-cv/web test
yarn workspace @working-cv/web typecheck
yarn lint
```

Expected: PASS with no imports from `~/lib/i18n` and no runtime title mutation.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src apps/web/index.html
git commit -m "refactor(web): use typed localized messages"
```

---

### Task 3: Inactive Framework and Compatibility Configuration Cleanup

**Files:**

- Delete: `packages/typescript-config/nextjs.json`
- Modify: `packages/typescript-config/AGENTS.md`
- Modify: `nx.json`
- Modify: `apps/web/relay.config.json`
- Modify: `scripts/check-no-excuse.mjs`
- Modify: `scripts/check-no-excuse.test.mjs`
- Modify: `scripts/check-workspace-boundaries.mjs`
- Modify: `packages/design-system/src/components/avatar/avatar.tsx`
- Modify: root `AGENTS.md`
- Remove local artifact: `apps/web/.next/`

**Interfaces:**

- Produces: configuration that names only active Vite, Relay, Cloudflare, and workspace outputs
- Preserves: the product's `Next.js` skill candidate

- [ ] **Step 1: Update quality tests to express active boundaries**

Remove assertions and fixtures that special-case `next-env.d.ts`, `.next`, and `better-auth/next-js`. Preserve boundary checks for actual forbidden cross-workspace imports. Run the script tests and confirm they fail against the unchanged implementation.

- [ ] **Step 2: Remove inactive configuration**

Delete the unused TypeScript preset and local `.next` artifact. Remove `.next` outputs and excludes from Nx and Relay. Replace the avatar lint suppression with the active generic accessibility rule and an external-contract JSDoc only if a suppression remains necessary.

- [ ] **Step 3: Align workspace instructions**

Describe `apps/web` as a Vite/TanStack Router client application in root instructions. Remove generated Next.js artifact exceptions and framework preset requirements. Preserve current naming, test, GraphQL, and deployment constraints.

- [ ] **Step 4: Verify quality tooling**

Run:

```bash
node --test scripts/check-no-excuse.test.mjs scripts/check-workspace-boundaries.test.mjs
yarn quality:no-excuse
yarn quality:boundaries
yarn lint
```

Expected: PASS and `git ls-files` returns no project framework file containing `nextjs` or `next-env`.

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md nx.json apps/web packages scripts
git commit -m "chore(root): remove inactive framework configuration"
```

---

### Task 4: Research Information Architecture and Validator

**Files:**

- Modify: `research/README.md`
- Create: `research/template.md`
- Create: `research/external/*.md` from authoritative current external evidence
- Create: `research/internal/*.md` from authoritative current repository decisions
- Delete: superseded flat `research/*.md` notes after retaining current evidence
- Modify: `scripts/check-research.mjs`
- Modify: `scripts/check-research.test.mjs`

**Interfaces:**

- Produces: `validateResearchNote(source, type, pathExists)` or an equivalently explicit validator
- Produces: recursive discovery under `research/external/` and `research/internal/`

- [ ] **Step 1: Write failing validator tests**

Add fixtures proving:

- external notes require Reviewed, Sources, Adopt, Do Not Adopt, Provenance, and Local Evidence;
- internal notes require Decision, Rationale, and Local Evidence but no external URL;
- `research/template.md` and `research/README.md` are excluded;
- nested notes are discovered recursively;
- missing evidence paths fail with the repository-relative path.

Run: `node --test scripts/check-research.test.mjs`

Expected: FAIL because the current validator handles only flat external-style notes.

- [ ] **Step 2: Implement type-aware recursive validation**

Use the directory segment to select the contract. Keep local evidence path validation and allow evidence under `apps/`, `packages/`, `specs/`, `docs/`, `research/`, plus root `DESIGN.md` and `AGENTS.md`.

- [ ] **Step 3: Create the templates and classify current evidence**

Make `research/template.md` contain copyable External and Internal templates. Retain external primary-source research only when the source was revalidated and its local evidence exists. Retain internal notes only when they explain a current decision not already covered better by a spec. Delete plans, completed reviews, and duplicated decisions.

- [ ] **Step 4: Verify research contracts**

Run:

```bash
node --test scripts/check-research.test.mjs
yarn quality:research
```

Expected: PASS for both note types and recursive discovery.

- [ ] **Step 5: Commit**

```bash
git add research scripts/check-research.mjs scripts/check-research.test.mjs
git commit -m "docs(root): organize research evidence"
```

---

### Task 5: Current-State Documentation and Contract Alignment

**Files:**

- Modify: `DESIGN.md`
- Modify or delete: `docs/**/*.md`
- Modify or delete: `specs/**/*.md`
- Modify or delete: `plans/**/*.md`
- Modify: workspace `AGENTS.md` files where architecture descriptions are stale
- Regenerate: `apps/server/schema.graphql`
- Regenerate: `apps/web/src/__generated__/**` only when source schema or operations require it

**Interfaces:**

- Consumes: Tasks 1–4 runtime and repository contracts
- Produces: current architecture documentation with direct evidence links

- [ ] **Step 1: Audit every tracked Markdown document against source**

Classify each statement as current, contradicted, unverifiable, or historical. Delete contradicted and historical statements. Delete a whole document when it only describes an inactive feature or completed transition. Keep operationally necessary D1 migration instructions because schema migration files are an active database mechanism.

- [ ] **Step 2: Rewrite web and server specifications**

Replace the Next.js app-router specification with the TanStack Router route contract. Define Paraglide locale behavior, absolute web callback URLs, API provider callbacks, encrypted documents, public snapshots, and account recovery as present-tense contracts. Remove references to plaintext CV compatibility fields and finalize-migration operations that do not exist in the schema.

- [ ] **Step 3: Align package and platform specifications**

Remove the inactive TypeScript preset from package specs. Ensure quality-gate, test-suite, deployment, Relay, and standalone-server docs match package scripts and checked-in configuration. Avoid phrases that contrast the current implementation with an earlier implementation.

- [ ] **Step 4: Generate and verify GraphQL contracts**

Run:

```bash
yarn workspace @working-cv/server schema
yarn workspace @working-cv/server schema:check
yarn workspace @working-cv/web relay:check
```

Expected: PASS with no obsolete legacy fields or mutations in the schema or operations.

- [ ] **Step 5: Run documentation searches**

Search all tracked documentation for inactive framework claims, absent GraphQL fields, and transition wording. Review every match manually because words such as `migration` and `compatibility` can describe active D1 or public API contracts.

- [ ] **Step 6: Commit**

```bash
git add DESIGN.md docs specs plans apps/server/schema.graphql apps/web/src/__generated__ apps/*/AGENTS.md packages/*/AGENTS.md
git commit -m "docs(root): align current architecture contracts"
```

---

### Task 6: Full Verification, OAuth Evidence, and Pull Request

**Files:**

- Modify only files required to correct verification failures
- Create: task evidence under the SDD workspace, not the repository

**Interfaces:**

- Consumes: all previous task commits
- Produces: a pushed feature branch and ready-for-review GitHub pull request targeting `main`

- [ ] **Step 1: Run the repository completion audit**

For each requirement in `docs/superpowers/specs/2026-08-02-repository-modernization-design.md`, record the file, command output, or live response that proves it. Treat missing or indirect evidence as incomplete.

- [ ] **Step 2: Run all local quality gates**

Run:

```bash
yarn lint
yarn typecheck
yarn test
yarn verify
yarn workspace @working-cv/web build:cloudflare
```

Run `yarn test:e2e` when local authentication and browser prerequisites are available. If an external OAuth provider prevents automated completion, verify the application-generated sign-in request and callback values directly and report the provider-console action separately.

- [ ] **Step 3: Verify production URL contracts**

Inspect the Better Auth sign-in response or request construction and prove these values:

```text
Provider callback (Google Authorized redirect URI):
https://api.working.cv/api/auth/callback/google

Application callback after successful authentication:
https://www.working.cv/dashboard
```

Also identify local development values from the active Vite and server configuration. Do not infer values from stale documentation.

- [ ] **Step 4: Request whole-branch code review**

Dispatch a reviewer with the design, plan, `origin/main` base SHA, branch HEAD SHA, and verification evidence. Resolve every critical or important finding, rerun affected gates, and request a scoped re-review.

- [ ] **Step 5: Push and open the pull request**

Push `refactor/modernize-repository`, create a ready-for-review PR targeting `main`, and include:

- the architecture and i18n changes;
- removed inactive contracts and documentation;
- test and build evidence;
- the exact provider callback and application callback URLs;
- the Google Cloud Console action required from the user.

- [ ] **Step 6: Check CI state**

Use `gh pr checks --watch` within a bounded interactive session. Fix branch-owned failures, push updates, and leave the PR ready for review when required checks pass.
