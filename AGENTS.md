# Agent map

Read [docs/README.md](docs/README.md) before you explore the repository.
Follow the nearest `AGENTS.md` for each changed path.

## Shared rules

- Use Yarn, Oxfmt, and Oxlint.
- Use Aside CLI (`aside`) for local and agent browser verification.
- If Aside is unavailable, report the limitation. Do not use another local browser automation tool.
- Keep Playwright regression tests in GitHub CI.
- Follow [issue delivery](docs/issue-workflow.md) to open a pull request.
- Follow [technical writing](docs/technical-writing.md) for documentation, specs, comments, issues, and pull requests.
- Remove unused compatibility layers, redirects, and environment variables.
- Regenerate `**/__generated__/**`, `schema.graphql`, and Drizzle metadata through their owning commands.
- Change remote D1, deployments, secrets, or external systems only within the user's explicit request.
- Preserve unrelated changes in the working tree.

## Workspace map

| Path                         | Responsibility                      | Guidance                                           |
| ---------------------------- | ----------------------------------- | -------------------------------------------------- |
| `apps/server`                | Worker, authentication, GraphQL, D1 | [Server](apps/server/AGENTS.md)                    |
| `apps/web`                   | Web routes, forms, Relay            | [Web](apps/web/AGENTS.md)                          |
| `packages/design-system`     | Shared UI and tokens                | [Design system](packages/design-system/AGENTS.md)  |
| `packages/icon`              | SVG icons and wordmarks             | [Icons](packages/icon/AGENTS.md)                   |
| `packages/typescript-config` | Shared TypeScript presets           | [TypeScript](packages/typescript-config/AGENTS.md) |
| `packages/cv-document`       | Shared CV document contract         | [Documents](packages/cv-document/AGENTS.md)        |
| `packages/username`          | Username validation                 | [Usernames](packages/username/AGENTS.md)           |
| `docs/storybook`             | Component examples                  | [Storybook](docs/storybook/AGENTS.md)              |
| `research`                   | Sources for current decisions       | [Research](research/README.md)                     |

## Implementation

- Follow the [Relay contract](docs/relay.md) for server state.
- Use an existing design-system component before you add application UI with the same role.
- Follow the [research guide](research/README.md) before you adopt an external example.
- Use kebab-case paths, PascalCase React components, and camelCase functions and variables.
- Put unit tests beside their source as `*.test.*` and type contracts as `*.type-test.*`.
- Put Playwright tests in `e2e/*.spec.ts`.

Follow the [quality contract](docs/QUALITY.md) for verification.
