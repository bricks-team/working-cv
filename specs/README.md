# Specs

This directory contains the current product and engineering contracts. A spec names its runtime
evidence, observable behavior, and verification commands.

## Evidence Hierarchy

1. `research/` records dated primary-source evidence, adoption decisions, rejected alternatives, provenance, and local evidence links.
2. `DESIGN.md` records current product-level visual and interaction decisions.
3. `specs/` defines observable implementation contracts and acceptance evidence.
4. Source, tests, Storybook, and manual QA prove the shipped implementation.

Research is not a product contract. When an external reference changes, review it again before changing local behavior; when product behavior changes, update the affected design decision and spec in the same pull request.

## Layout

- `process/`: how specs are written and maintained.
- `web/`: Vite/TanStack Router routes, screens, localization, and client interactions.
- `server/`: API, authentication, CORS and sessions, database, recovery, Relay, and deployment
  contracts.
- `server/encrypted-user-data.md`: private CV encryption, recovery, and public publication
  boundaries.
- `packages/`: shared workspace packages consumed by apps.
- `docs/`: documentation and Storybook surfaces.
- `platform/`: monorepo tooling, CI, and release constraints.

## Short Spec Shape

```md
# <Area>

## Target

One sentence describing the outcome.

## Context

- Current code anchors.
- Existing behavior or constraints.

## Contract

- Required behavior.
- Explicit non-goals when useful.

## Done

- Observable completion criteria.

## Verification

- Commands, tests, manual QA, or review checks.
```

Keep specs brief and present-tense. Delete a spec when its contract no longer exists; Git history is
the archive. Use repository-relative links for local evidence and primary URLs for external
research.
