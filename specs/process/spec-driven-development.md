# Spec Driven Development

## Purpose

This document defines how this repository turns product intent into implementation-ready specifications. A good spec makes the intended behavior explicit before code changes begin, gives reviewers a stable contract to evaluate, and keeps implementation, tests, and release notes aligned.

## Core Principles

- Start with the user problem, not the technical solution.
- Define observable behavior before implementation details.
- Keep the spec small enough to review, but complete enough to build from.
- Prefer explicit non-goals over implicit scope limits.
- Treat acceptance criteria as the source of truth for tests and QA.
- Update the spec when the product decision changes; do not let code become the only record.
- Separate external evidence, product decisions, implementation contracts, and verification evidence.

## Reference Research

Use primary documentation or official repositories when external products inform a decision. Store durable notes in `research/` with the source URL, review date, observed principle, adopted behavior, rejected behavior, provenance constraints, and local implementation evidence.

External references are inputs, not authorities over the product. Do not copy source, branding, APIs, or token names by default. If code reuse is proposed, verify the exact file's license and record the decision before implementation. Revalidate time-sensitive claims when the affected contract changes.

The handoff path is:

1. Research records evidence and alternatives.
2. `DESIGN.md` records the working.cv decision.
3. A focused spec defines observable behavior and acceptance criteria.
4. Implementation and tests provide evidence against that contract.

## OpenAI-Style Prompt Contract

OpenAI Codex guidance recommends giving an agent four task anchors: goal,
context, constraints, and done-when criteria. Specs in this repository use the
same shape so a human reviewer or coding agent can move from document to
implementation without guessing.

- `Goal`: the user-facing or system-facing outcome.
- `Context`: relevant files, folders, routes, errors, and prior decisions.
- `Constraints`: architecture, safety, style, API, or rollout limits.
- `Done when`: observable behavior and verification evidence.

## Recommended Spec Structure

Use this structure for feature specs, behavior changes, and larger refactors.

```md
# <Feature or Change Name>

## Status

Draft | Ready for implementation | In progress | Shipped | Superseded

## Context

What problem are we solving, for whom, and why now?

## Goals

- User-facing or system-facing outcome.

## Non-Goals

- Explicitly excluded behavior or follow-up work.

## Requirements

### Functional Requirements

- The system must...

### Non-Functional Requirements

- Performance, accessibility, reliability, privacy, security, compatibility, or operational constraints.

## User Flows

1. User/system starts from...
2. User/system does...
3. System responds by...

## Data and API Contracts

- GraphQL queries, mutations, fragments, schema changes, validation rules, and persistence expectations.

## UI and Interaction Notes

- Components, states, accessibility requirements, responsive behavior, and copy constraints.

## Acceptance Criteria

- [ ] Given..., when..., then...

## Test Plan

- Unit:
- Integration:
- E2E/manual QA:
- Regression risk:

## Rollout and Migration

- Deployment order, feature flags, data migrations, backfill, rollback, and monitoring.

## Open Questions

- Question, owner, and decision deadline.

## Decision Log

- Date, decision, rationale, and rejected alternatives.
```

## Writing Guidelines

### Make Behavior Testable

Write requirements so a reviewer can prove whether they are satisfied. Avoid vague words such as "better", "fast", or "intuitive" unless they are paired with a measurable or observable standard.

Prefer:

- "The profile editor shows an inline validation message when the username is empty."
- "The page remains keyboard navigable using Tab, Shift+Tab, Enter, Escape, and Arrow keys where applicable."

Avoid:

- "The editor should be easy to use."
- "The page should handle errors nicely."

### Separate Problem, Contract, and Approach

The problem statement explains why the work exists. Requirements define the contract. Implementation notes describe one acceptable path. Keeping these separate makes it possible to review product behavior without prematurely locking code design.

### Capture Negative Space

Non-goals are required for any spec that could naturally expand. They prevent accidental scope creep and clarify which follow-up work should be tracked separately.

### Keep Acceptance Criteria Concrete

Acceptance criteria should use clear scenario language:

```md
- [ ] Given a signed-in user with no resume entries, when they open the resume page, then the empty state is shown with a primary action to create the first entry.
```

Every acceptance criterion should map to at least one of:

- Automated test
- Storybook state
- Manual QA step
- Code review checklist item

## Repository-Specific Practices

- Put specs in `specs/` using kebab-case file names.
- Keep each spec focused on one feature, behavior change, or architectural decision.
- For frontend server state, describe GraphQL ownership clearly: page-level queries, child fragments, schema changes, and Relay artifact regeneration needs.
- For UI work, name any existing `@working-cv/design-system` components that should be used.
- For accessibility-sensitive behavior, specify keyboard, focus, labeling, and screen reader expectations.
- For risky changes, document rollback steps before implementation starts.
- When a spec changes after implementation begins, update the decision log with the reason.
- Link research only when it materially affects the contract; keep external product names out of application APIs and source identifiers.
- Map each material design decision to an authoritative token, component, route, Storybook state, test, or manual QA step.

## Review Checklist

Before implementation starts, reviewers should be able to answer "yes" to each item:

- [ ] The user or system problem is clear.
- [ ] Goals and non-goals are explicit.
- [ ] Requirements describe observable behavior.
- [ ] Data, API, and UI contracts are documented where relevant.
- [ ] Acceptance criteria are testable.
- [ ] The test plan covers the highest-risk behavior.
- [ ] Open questions have owners or have been resolved.
- [ ] Rollout, migration, and rollback risks are addressed when relevant.

## Implementation Handoff

A spec is ready for implementation when:

- Status is `Ready for implementation`.
- No blocking open questions remain.
- Acceptance criteria cover the intended behavior.
- The test plan identifies the minimum verification needed before merge.
- Any schema, data, or rollout risks have an explicit owner.

During implementation, treat the spec as the contract. If code discovery reveals that the spec is wrong or incomplete, update the spec first or in the same change set as the implementation.

## Spec Lifecycle

1. `Draft`: Intent is being shaped. Open questions are expected.
2. `Ready for implementation`: Scope and acceptance criteria are stable.
3. `In progress`: Implementation has started.
4. `Shipped`: The behavior is released or merged.
5. `Superseded`: Another spec or decision replaces this one.

Do not delete superseded specs unless they contain sensitive information. Link to the replacement and keep the decision history available for future maintainers.
