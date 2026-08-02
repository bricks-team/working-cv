### Git Workflow

- **Do not push directly to main.** All changes go through feature branches and pull requests.
- Branch naming: `<type>/<description>` (e.g. `feat/login`, `fix/auth-secret`, `chore/ci-and-cleanup`).
- Commit messages: [Conventional Commits](https://www.conventionalcommits.org/) format, scope required.
  - Allowed scopes: `web`, `ui`, `icon`, `typescript-config`, `root`.
  - Examples: `feat(web): add OAuth login`, `fix(ui): button disabled state`.

### Code Style

- Formatter: Oxfmt. Linter: Oxlint.
- Package manager: yarn.
- Remove incidental code comments. Keep comments only when they document non-obvious invariants, public compatibility contracts, deprecations, or external tool/runtime constraints; write those comments as JSDoc (`/** ... */`) immediately above the symbol or block they document.
- Do not add `//` or plain `/* ... */` comments in code unless a generated file or external tool contract requires that exact syntax.
- Exclude generated artifacts from source-quality pattern scans and manual cleanup passes, including `**/__generated__/**`, `schema.graphql`, and Drizzle metadata.

### Instructions

- Write all code and comments in English.
- If you modified frontend code, run `yarn lint` from the repository root before finishing your task.
- Commit your work as frequently as possible using git. Do NOT use the `--no-verify` flag.
- Run `git commit` only after `git add`; once files are staged, commit without unnecessary delay.
- If a commit fails because workspace binaries are missing, run `yarn install` at the repository root and retry.
- After addressing pull request review comments and pushing updates, mark the corresponding review threads as resolved.
- When no explicit scope is specified and you are currently working within a pull request scope, interpret instructions within the current pull request scope.
- Do not guess; search the web instead.
- When accessing `github.com`, use the GitHub CLI (`gh`) instead of browser-based workflows when possible.
- Use GraphQL + Relay for frontend server-state management: page-level components own queries, child components declare fragments. The GraphQL schema (Pothos + graphql-yoga) is served at `/api/graphql`; run `yarn relay` (in `apps/web`) to regenerate the schema and Relay artifacts before typecheck/build.
- Stage only relevant files and exclude auto-generated files.
- Split unrelated changes into separate commits for clarity.

### Monorepo Structure Map

- `apps/`: Standalone applications consumed by end users.
  - `apps/web/`: `@working-cv/web` — Vite/TanStack Router client application.
  - `apps/server/`: `@working-cv/server` — authentication, GraphQL, recovery, and D1 Worker.
- `packages/`: Shared packages consumed across apps.
  - `packages/design-system/`: `@working-cv/design-system` — UI component library.
  - `packages/icon/`: `@working-cv/icon` — icon set.
  - `packages/typescript-config/`: `@working-cv/typescript-config` — shared TypeScript configurations.
- `docs/`: Documentation and development tools.
  - `docs/storybook/`: `@working-cv/storybook` — component explorer (Storybook).
- `AGENTS.md`: This file — repository-wide rules for AI agents.
- `CLAUDE.md`: Points to this file.
- `.oxlintrc.json`: Oxlint configuration.
- `.oxfmtrc.json`: Oxfmt configuration.
- `lerna.json`: Lerna workspace orchestration configuration.
- `nx.json`: Lerna task pipeline configuration.
- `package.json`: Workspace package glob patterns (via `workspaces` field).
- `package.json`: Root package with shared dev tooling.

### Naming Rules

- Use kebab-case for file and directory names.
- Use PascalCase for React components.
- Use camelCase for functions and variables; use UPPER_SNAKE_CASE for environment variables.
- Package names follow the pattern `@working-cv/<name>`.

### Frontend Design Rules

- When a component exists in the `@working-cv/design-system` package, always use it instead of implementing a custom equivalent.
- Record external product research in `research/` using primary sources, a review date, explicit adopt/do-not-adopt decisions, provenance constraints, and local evidence links.
- Treat external references as behavioral evidence, not permission to copy source, branding, APIs, or token names.

### PR Review Response Policy

When asked to review comments on a GitHub PR:

1. Evaluate each comment and decide whether to apply the feedback.
2. Apply the change if it is clearly necessary (correctness, security, documented contract).
3. Reply to each comment thread with the decision and reasoning:
   - **Applied**: explain what was changed and why.
   - **Rejected**: explain why the feedback does not apply or conflicts with intentional design.
4. Resolve the comment thread after replying.

**GitHub API notes:**

- Reply: `gh api --method POST repos/{owner}/{repo}/pulls/{pr}/comments/{comment_id}/replies -f body="..."`
- Get thread node IDs (`PRRT_...`): GraphQL `repository.pullRequest.reviewThreads` → `nodes { id isResolved comments(first:1) { nodes { databaseId } } }`
- Resolve: GraphQL `mutation { resolveReviewThread(input: {threadId: "PRRT_..."}) { thread { isResolved } } }`
- Always reply first, then resolve every thread.

### Shell Command Safety Rules

- Use `$(...)` for command substitution; do not use legacy backticks in new scripts.
- Wrap all file paths in quotes by default in shell commands and scripts to prevent whitespace and glob-expansion bugs.

### CI Baseline

Repository-wide quality CI runs on every pull request.

Coverage expectations:

- `lint`: runs `yarn lint` (Oxlint + Oxfmt check) — fails if any issue is found.
- `typecheck`: runs `yarn typecheck` across all packages via Lerna.
- `test`: runs `yarn test` across all packages via Lerna.

All CI jobs must pass before a PR is merged.

### Test Selection

Choose tests by regression value, in this order:

- **P0 — required:** authentication, authorization, secret handling, data loss prevention, migrations, and external API or schema contracts.
- **P1 — retain:** critical user journeys, accessibility and keyboard behavior, complex state transitions, compatibility contracts, and demonstrated regressions.
- **P2 — selective:** meaningful boundary cases in pure business logic when a lower-level test is cheaper and clearer than browser coverage.
- **P3 — omit:** basic rendering, CSS class enumeration, native browser or framework behavior, test-discovery sentinels, and assertions that freeze internal implementation choices.

Every new test must identify the real regression it prevents and use the lowest test layer that can verify it. Do not add a test file merely because a source file exists. Test a contract at one layer unless another layer covers a materially different integration risk.
