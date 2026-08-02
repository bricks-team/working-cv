# Compact Test Suite Historical Plan

## Status

This document records the intent and completed direction of the compact-test-suite work. It is not an executable implementation checklist. Current repository files, package scripts, `AGENTS.md`, and `specs/platform/quality-gates.md` are authoritative when they differ from this record.

## Goal

Keep a compact monorepo suite that protects security, data integrity, accessibility, public contracts, and critical user flows without using numeric coverage as a proxy for quality.

## Testing policy established by the work

- P0 tests protect authentication, authorization, secrets, migrations, data loss prevention, and external contracts.
- P1 tests protect critical journeys, accessibility and keyboard behavior, complex state transitions, compatibility contracts, and demonstrated regressions.
- P2 tests selectively cover meaningful business-logic boundaries at the lowest useful layer.
- P3 rendering smoke tests, CSS class enumeration, framework behavior, and implementation-detail assertions are omitted.
- Generated Relay output, `apps/web/next-env.d.ts`, `apps/server/schema.graphql`, and `apps/server/drizzle/meta/**` remain outside manual test cleanup.

## Current suite map

### Repository contracts

- `scripts/check-no-excuse.test.mjs` protects source-quality and repository identifier rules.
- `scripts/check-staged-files.test.mjs` protects staged-file command selection.
- `scripts/check-workspace-boundaries.test.mjs` protects the web/server dependency boundary.

### Design system

- Layout behavior and polymorphic types live in `packages/design-system/src/layout/layout.test.tsx` and `packages/design-system/src/layout/layout.type-test.tsx`.
- Actions and display contracts use the colocated Button, Badge, Chip, and Avatar tests.
- Form contracts use the colocated Field, Checkbox, RadioGroup, Select, Switch, and ChipInput tests. TextField and Textarea behavior is exercised through the Field integration contract rather than obsolete standalone Input APIs.
- Overlay and feedback contracts use the colocated Dialog, Menu, Tooltip, Callout, Spinner, and Skeleton tests where the local wrapper owns meaningful behavior.
- Date and month selection contracts live in `packages/design-system/src/components/date-picker/date-picker.test.tsx`.
- Responsive navigation contracts live in `packages/design-system/src/components/side-navigation/side-navigation.test.tsx`.
- Token completeness and source restrictions live in `packages/design-system/tokens/tokens.test.ts` and `packages/design-system/tokens/source-quality.test.ts`.

The current component APIs use the generic layout `as` discriminator and Base UI composition for interactive components. There is no legacy render-function layout contract, compatibility-only dialog alias, Dropdown component, standalone Input component, or DayPicker directory to preserve.

### Web application

- Middleware, environment parsing, URL safety, Relay serialization, server-client proxying, and theme-provider behavior use focused unit tests under `apps/web/src`.
- Dashboard interaction tests cover shell behavior, list editing, position forms, sorting, and loading states under `apps/web/src/app/(protected)/dashboard/_components/__tests__`.
- Onboarding and shared confirmation behavior use focused component tests.
- Browser workflows remain in `apps/web/e2e/critical-workflows.spec.ts` and are selected according to the root P0–P3 policy.

### Server and icons

- Server environment, routing, validation, GraphQL authorization, ordering, and schema-output contracts use focused tests under `apps/server/src`.
- Icon exports and accessible SVG behavior are covered by `packages/icon/src/__tests__/icons.test.tsx`.

## Verification

Run from the repository root:

```bash
yarn lint
yarn typecheck
yarn test
yarn quality:no-excuse
yarn quality:boundaries
```

Run `yarn test:e2e`, production builds, schema checks, and Relay checks when the changed contract requires those integration layers. Dependency and dead-code audits are diagnostic checks; their output must be evaluated against framework and generated-code conventions rather than treated as an unconditional zero-finding gate.
