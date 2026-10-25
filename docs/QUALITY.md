# Quality contract

Start with checks near the changed contract. Run the full local suite before pushing.
Keep tests that reduce user risk. Test count alone does not establish quality.

## Commands

| Purpose                                                                | Command                                              |
| ---------------------------------------------------------------------- | ---------------------------------------------------- |
| Generate contracts, lint, format, ownership, writing, specs, and types | `yarn verify`                                        |
| Unit and repository tests                                              | `yarn test`                                          |
| D1 schema, queries, migrations, and recovery                           | `yarn workspace @working-cv/server test:integration` |
| Complete browser regression                                            | `yarn test:e2e`                                      |
| Complete local gate                                                    | `yarn verify:local`                                  |

Workspace commands use Yarn `workspaces foreach`. Exclude the root from recursive commands.
Build in dependency order, including development dependencies. Run development servers in parallel.
Each test workspace owns `.artifacts/vitest` so parallel runs cannot remove another workspace's cache.
Install Playwright Chromium before pushing. The pre-push hook runs `yarn verify:local`.

The security audit includes direct and transitive production and development dependencies.
An advisory or registry failure stops verification. Deprecation notices alone do not stop it.
Do not add advisory exceptions. Prefer compatible security patches and verify their complete regression.

GitHub runs separate quality, unit, D1 integration, production build, and browser smoke jobs.
Release readiness requires all five jobs to succeed. Cancelled, skipped, and failed jobs cannot satisfy readiness.
Draft pull requests skip these jobs until they become ready for review.
Use Release readiness as the required merge check.

## Select tests

Automate authentication, authorization, encryption, publication, data loss, migration, and user-input boundaries.
Retain accessibility, keyboard behavior, complex state changes, and actual regressions.
Do not test CSS class lists, decoration, or framework prop forwarding.
Protect shared behavior in its owning package and verify representative application connections.
Before removing a test, identify the remaining contract that protects its risk.

Test pure calculations without React. Use independent rules or fixed fixtures for expected results.
Calendar tests use the Gregorian 400-year cycle, month lengths, and weekday accumulation.
Timeline tests use explicit month boundaries. Ordering tests preserve entries while ignoring unknown and repeated IDs.
Use component tests for save recovery, visibility, focus, and keyboard contracts that require DOM integration.

## Browser evidence

Browser tests use isolated local D1 and web servers. They do not modify production data.
Cases that need isolation create a new account and session for each execution and retry, then remove them.
Test history, application copies, backup restoration, and connection revocation at the server boundary when no web management screen exists.

Compare loading and loaded geometry at the same viewport and locale.
Exclude skeleton previews from interaction and the accessibility tree.
Compare relevant images before and after a visual change, then operate the actual links, buttons, forms, and keyboard flow.
A screenshot alone cannot establish functional acceptance.

Playwright retains failure traces. CI keeps smoke traces for seven days.
Paraglide development output uses `.artifacts/paraglide-dev`; production and type checks use `src/paraglide`.
Separate output paths prevent the development server from deleting verification inputs.

## Delivery evidence

Record commands, results, head commit, and remaining gaps on the issue or pull request.
Do not report an unrun check as passed. Source and actual command output take precedence over generated summaries.
For privacy or publication changes, state defaults, consent, and revocation behavior.
Follow [issue delivery](issue-workflow.md) for review and merge.
Follow [operations](OPERATIONS.md) for deployment, schema inventory, key rotation, and recovery checks.
