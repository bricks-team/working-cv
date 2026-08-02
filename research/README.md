# Product Reference Research

This directory records primary-source evidence used to inform product and engineering decisions. Research is context, not a runtime dependency or a license to copy external code.

## Required Shape

Every research note must include:

- the primary source URL and the date reviewed;
- the useful behavior or principle observed;
- what working.cv adopts and what it deliberately does not adopt;
- local files or tests that prove the resulting decision;
- license or provenance constraints when source code is involved.

Superseded or unverified notes are removed rather than kept beside authoritative research. Git history remains the archive.

## Document Hierarchy

1. Research explains the evidence and alternatives considered.
2. `DESIGN.md` records the current product-level design decisions.
3. `specs/` turns those decisions into implementation contracts.
4. Source, tests, Storybook, and manual QA provide implementation evidence.

When these layers disagree, update the stale layer in the same pull request as the behavior change. Revisit time-sensitive external claims before relying on them; a previous review date is not proof that a source is still current.
