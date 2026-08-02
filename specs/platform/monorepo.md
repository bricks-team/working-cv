# Monorepo

## Target

Keep workspace boundaries clear across apps, packages, and docs.

## Context

- Root package manager: Yarn 4, pinned by [`package.json`](../../package.json).
- Workspace task runner: Lerna with the pipeline in [`nx.json`](../../nx.json).
- Workspaces: `apps/*`, `packages/*`, and `docs/*`.
- Browser application: `apps/web`.
- Auth, GraphQL, and D1 Worker: `apps/server`.
- Root scripts proxy lint, build, typecheck, and test.

## Contract

- End-user apps belong in `apps`.
- Shared libraries belong in `packages`.
- Documentation apps belong in `docs`.
- Cross-package changes keep dependency direction explicit.
- Web code reaches server behavior only through HTTP; it must not import server,
  database, or GraphQL implementation modules.

## Done

- New code lands in the correct workspace and package.
- Root scripts continue to work across the monorepo.

## Verification

- Run `yarn lint`.
- For shared changes, run `yarn typecheck` and targeted workspace tests.
- Run `yarn quality:boundaries` after moving code across app ownership boundaries.
