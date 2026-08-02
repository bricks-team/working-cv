# Specs

This directory is the working contract for product and engineering changes.
Specs follow the OpenAI Codex guidance shape: state the goal, provide context,
name constraints, define "done when", and keep verification close to the work.

Reference: OpenAI Codex best practices,
`https://developers.openai.com/codex/learn/best-practices`.

## Evidence Hierarchy

1. `research/` records dated primary-source evidence, adoption decisions, rejected alternatives, provenance, and local evidence links.
2. `DESIGN.md` records current product-level visual and interaction decisions.
3. `specs/` defines observable implementation contracts and acceptance evidence.
4. Source, tests, Storybook, and manual QA prove the shipped implementation.

Research is not a product contract. When an external reference changes, review it again before changing local behavior; when product behavior changes, update the affected design decision and spec in the same pull request.

## Layout

- `process/`: how specs are written and maintained.
- `web/`: user-facing Next.js routes, screens, and client interactions.
- `server/`: API, auth, database, middleware, Relay, and deployment contracts.
- `server/e2ee-user-data.md`: private CV encryption, recovery, and public publication boundaries.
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

Keep specs brief. Add detail only when it changes implementation, review, or QA.
Use repository-relative paths for local evidence and primary URLs for external research.
