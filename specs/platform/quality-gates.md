# Quality Gates

## Target

Keep repository changes reviewable, formatted, typed, and covered by the
smallest useful verification.

## Context

- Formatter: Oxfmt through `yarn lint`. Linter: Oxlint through `yarn lint`.
- Typecheck: `yarn typecheck`.
- Tests: `yarn test`.
- Relay consistency: `yarn workspace @working-cv/web relay:check`.
- Boundary enforcement: `yarn quality:boundaries`.
- Local D1 integration: `yarn workspace @working-cv/server test:integration`.
- Critical browser workflows when affected: `yarn test:e2e`.
- Production bundles: server `build` and web `build:cloudflare` workspace scripts.
- Pull request jobs: [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).

## Contract

- Frontend code changes must run `yarn lint`.
- GraphQL query or schema changes must regenerate Relay artifacts.
- Generated files are committed only when they are the direct output of the source change.
- Tests protect security, data, accessibility, compatibility, and user-flow
  contracts at the lowest sufficient layer. Numeric coverage is not a quality gate.
- Commits must use scoped Conventional Commits as defined in `AGENTS.md`.
- External reference names may appear in `research/` for provenance, but remain prohibited in product source and APIs unless a documented interoperability contract requires them.
- Research notes use primary sources, include a review date, distinguish adopted and rejected behavior, and identify local evidence.
- Ready-for-review pull requests run static checks, unit plus D1 integration tests, and Chromium
  browser tests as separate jobs.
- CI must never use remote D1 or deployment credentials.

## Done

- The changed behavior is implemented and verified.
- The final diff contains only files relevant to the requested change.

## Verification

- Start with targeted tests for changed behavior.
- Escalate to `yarn typecheck`, `yarn test`, or `yarn build` when scope requires.
- Run local D1 integration, browser, and production build checks when the affected
  contract requires them.
- Run `yarn verify` for the complete static gate set.
- Run `yarn quality:no-excuse` when changing research boundaries, shared design-system identity, or prohibited identifiers.
- Run `yarn quality:research` when changing research notes or their evidence paths.
