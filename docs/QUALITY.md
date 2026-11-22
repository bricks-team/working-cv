# Quality contract

Run the checks for the changed contract first. Before you push, run the local automated suite and applicable Aside browser checks.
Keep tests that reduce user risk. A test count does not show which risks the tests cover.

## Commands

| Purpose                                                                | Command                                              |
| ---------------------------------------------------------------------- | ---------------------------------------------------- |
| Audit all dependency scopes                                            | `yarn security:audit`                                |
| Generate contracts, lint, format, ownership, writing, specs, and types | `yarn verify`                                        |
| Unit and repository tests                                              | `yarn test`                                          |
| D1 schema, queries, migrations, and recovery                           | `yarn workspace @working-cv/server test:integration` |
| CI browser smoke regression                                            | `yarn test:e2e:smoke`                                |
| Build all workspaces                                                   | `yarn build`                                         |
| Local non-browser gate                                                 | `yarn verify:local`                                  |

Use Yarn `workspaces foreach` for workspace commands. Exclude the root from recursive commands.
Build in dependency order, including development dependencies. Run development servers in parallel.
Each test workspace owns its Vite and Vitest module caches under `.artifacts`.
Parallel runs cannot remove another workspace's cache.
The pre-push hook runs the non-browser `yarn verify:local` gate.
Use Aside CLI for local browser verification. Record the actions, observed results, and cleanup on the pull request.
If Aside is unavailable, report the limitation. Do not substitute another local browser automation tool.
GitHub CI retains the Playwright browser smoke gate.

The security audit includes direct and transitive production and development dependencies.
An advisory or registry failure stops verification. Deprecation notices alone do not stop it.
Do not add advisory exceptions. Prefer compatible security patches and verify their complete regression.

GitHub runs separate quality, unit, D1 integration, production build, and browser smoke jobs.
Release readiness passes only if all five jobs succeed.
Draft pull requests skip these jobs until they become ready for review.
Use Release readiness as the required merge check.

## Dependency maintenance

Use the supported runtime and committed Yarn release described in [local development](development.md).
Review registry metadata with `yarn npm info <package> --fields version,engines,peerDependencies` and check upstream release notes.
Select an explicit version or range with `yarn up <package>@<range>` to update every workspace that uses it.
Keep coupled packages, including TanStack Start and its Router dependency, on compatible versions.
Retain Yarn's minimum release age gate when selecting newly published versions.

Use `yarn up -R <package>` to refresh matching transitive resolutions without changing workspace manifests.
Review each resolution and patch against its consumer. Remove it when the upstream dependency no longer needs it.
Record compatibility decisions and primary sources in [research](../research/README.md).

Run `yarn install --immutable` after updating manifests and the lockfile.
Inspect peer warnings and generated changes before running `yarn verify:local`.
Include Cloudflare output verification with `yarn workspace @working-cv/web verify:cloudflare` after the production build.

## Turn observed failures into lint rules

Record the failing example, affected consumers, and user impact on the implementation issue.
Use an existing Oxlint rule when it expresses the contract. Use a local plugin for repository-specific syntax rules.
Read token declarations from their owners instead of copying an allowed-value list.

Before you enable a rule, run it in every affected workspace. Fix violations and inspect each false positive.
Test failing examples and valid counterexamples through Oxlint, including variants, templates, comments, and conditional expressions.
Keep diagnostics attached to source locations. Do not replace a token automatically when its meaning is uncertain.

| Rule                           | Contract                                                                               | Evidence beyond lint                      |
| ------------------------------ | -------------------------------------------------------------------------------------- | ----------------------------------------- |
| `design/semantic-utilities`    | Static classes use declared semantic colors, radii, spacing, typography, and durations | Rendered themes, focus, and layout        |
| `design/reduced-press-motion`  | Press transforms require `motion-safe`; static resets remain valid                     | Actual pressed state under reduced motion |
| `design/layout-prop-conflicts` | JSX classes do not override inline layout props or fixed stack direction               | Responsive control order and text width   |

The plugin checks JSX classes, `className` properties, and named class or recipe constants and functions.
The plugin checks class helpers only in those positions. It does not check helpers in labels or other text.
Flex and stack components set display through inline styles. Use `Box` when responsive classes must control display.
The plugin does not evaluate dynamic classes, CSS modules, or computed styles.
Application aliases remain scoped to the web application. Shared components and stories use design-system tokens.
Test fixtures can contain invalid examples. Product code must not use a broad suppression to bypass these rules.

Use browser regression for clipping, heading structure, loading geometry, and interaction failures.
Keep visual review for hierarchy and surface meaning. Static checks cannot establish those results.

## Test contracts

Follow [testing](testing.md) for retention, ports, lifecycle, focused-case checks, and compiler coverage.
Calendar regression uses the Gregorian 400-year cycle. Timeline and ordering tests use independent month boundaries and explicit fixtures.

## Browser evidence

Local Aside checks and CI browser tests use isolated D1 and web servers. They do not modify production data.
Cases that need isolation create a new account and session for each execution and retry, then remove them.
If no web management screen exists, test the server boundary for history, application copies, backup restoration, and connection revocation.

Compare loading and loaded geometry at the same viewport and locale.
Exclude skeleton previews from interaction and the accessibility tree.
Compare relevant images before and after a visual change.
Operate the actual links, buttons, forms, and keyboard flow.
A screenshot alone cannot establish functional acceptance.

CI Playwright tests retain failure traces. CI keeps smoke traces for seven days.
Paraglide development output uses `.artifacts/paraglide-dev`; production and type checks use `src/paraglide`.
Separate output paths prevent the development server from deleting verification inputs.

## Delivery evidence

Record commands, results, head commit, and remaining gaps on the issue or pull request.
Do not report an unrun check as passed. If a generated summary disagrees with source or command output, use the source or command output.
For privacy or publication changes, state defaults, consent, and revocation behavior.
Follow [issue delivery](issue-workflow.md) for review and merge.
Follow [operations](OPERATIONS.md) for deployment, schema inventory, key rotation, and recovery checks.
