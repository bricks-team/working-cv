# Testing

Keep a test if it exercises code this repository owns and protects a distinct behavior that a caller can observe.
Test count, assertion count, file size, and mocked external ports do not establish value.
Small parsers, formatters, and configuration transformers can have useful unit tests.

## Review a test

| Decision    | Required evidence                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Keep        | A distinct behavior, input boundary, failure, cancellation, recovery, isolation, or generated-output contract |
| Consolidate | A retained owner covers the same risk after unique assertions and transitions move there                      |
| Remove      | No consumer, temporary probes, tautologies, implementation-spelling mirrors, or stronger surviving coverage   |

Record each changed file's decision and surviving evidence on its issue.
Before you remove a test that a spec references, update the [spec registry](../specs/registry.json).
Do not preserve a test count or add tests for simple reversible edits.

Use independent rules or fixed fixtures for expected results.
Do not call the implementation again to calculate its expected value.
Generated text can be valid output evidence. Execute generated scripts when their behavior is the contract.
A source spelling assertion cannot establish runtime behavior.

Retain authentication, authorization, encryption, publication, data-loss, migration, and user-input boundaries.
Keep accessibility, keyboard behavior, complex transitions, and actual regressions.
Do not test CSS class lists, decoration, or framework prop forwarding.
Design references do not require token-name, value, or component-structure parity.
Repository token rules check source references. They do not verify the rendered result.

## Structure and ports

Keep pure units beside their source. Follow the [agent map](../AGENTS.md) for entry naming and locations.
Use named runner imports and coherent domain suites. Scenario tables belong inside their owning suite.
Keep domain factories near their cases and create fresh mutable state per test.
Module mocks and hoisted port definitions can remain at module scope when the runner requires that lifetime.

Mock external transport, storage, clocks, or rendering ports while exercising the real owner.
Do not copy a library implementation into a test to establish parity.
Use actual DOM behavior when focus, keyboard interaction, or recovery needs browser integration.
Keep shared component behavior in its package and verify representative application connections.

## Resource lifetime

When you acquire a resource, register its cleanup. Use the test context's `onTestFinished` for per-test resources.
Clean dependent resources in reverse acquisition order. Await asynchronous work and disposal.
Use `beforeEach` and `afterEach` for shared setup. Share resources across cases only when the suite tests that lifecycle.

For server tests that need a document database, call `setupDocumentTest(onTestFinished)` in `beforeEach`.
`setupDocumentTest` creates a fresh database. It registers cleanup that runs even if the test fails.
Keep domain setup near its cases and name actions for the behavior they exercise.

The [shared setup](../scripts/vitest-setup.ts) restores clocks, spies, stubbed globals, and environment stubs after per-test resource cleanup.
The [lifecycle regression](../apps/web/src/lib/test-lifecycle.test.ts) checks that ordering across consecutive cases.
DOM setup owns component unmounting. Keep test-specific document, locale, storage, and manual mock-state cleanup with its owner.
Use `vi.spyOn`, `vi.stubGlobal`, and `vi.stubEnv` instead of untracked global replacement.
Global stubs belong in per-test setup rather than module scope.
Select fake clock functions with `toFake`. Include matching clear functions for timers and intervals.
Do not fake performance, dates, or animation scheduling unless the tested contract needs them.

## Execution and types

`yarn quality:tests` checks test-entry conventions and focused selections through parsed syntax.
It recognizes imported runners and fixture aliases. Dynamic runner construction still requires manual review.
Vitest rejects exclusive cases locally and in CI. Playwright also forbids exclusive cases in both environments.

Keep isolated workspace Vitest runners, JSX test files, Node repository suites, and CI Playwright browser tests.
For local browser checks and pull request evidence, follow the [quality contract](QUALITY.md#browser-evidence).
Do not import seokchon's native module loader, mobile rendering ports, or affected-test graph without a local consumer.
Full verification runs all suites, so filesystem inputs remain covered without a dynamic-input selection manifest.

Run both tests and type checks.
Workspace compilers include colocated tests and runner configuration. Full verification bypasses incremental caches. `yarn typecheck:test-support` checks shared TypeScript setup.
Repository JavaScript suites run under Node and remain outside the TypeScript checking claim.
Do not add file-level type suppression to make a test pass.

## Browser fixtures

Wait for an observable hydrated application boundary before injecting history changes or browser-only responses.
Public CV fixtures wait until ThemeProvider clears the bootstrap background and report hydration errors as test failures.
Use isolated local accounts and D1 for stateful boundaries. Never use production data as a test fixture.
Follow [quality](QUALITY.md) for browser geometry, artifacts, complete commands, and delivery evidence.
