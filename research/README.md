# Research Evidence

This directory preserves evidence that still explains a current repository decision. It is not a backlog, implementation plan, review log, or archive. Git history retains superseded material.

## Information Architecture

- `external/` contains revalidated primary or official external evidence. Every note records the review date, sources, adoption boundary, provenance constraints, and repository files that demonstrate the local outcome.
- `internal/` contains repository-owned decisions that are not already explained better by a current spec. These notes rely on local evidence and do not cite external URLs.
- `template.md` provides copyable contracts for both note types.

Subdirectories may group related notes. The validator discovers Markdown notes recursively under `external/` and `internal/`.

## Authority

External research is context, not a runtime dependency or permission to copy source, branding, APIs, assets, or token names. Current authority remains with:

1. `DESIGN.md` for product-level design decisions;
2. `specs/` for implementation contracts;
3. source, tests, and Storybook for implemented behavior;
4. external research for evidence and rejected alternatives.

When these layers disagree, update or remove the stale research. Revalidate time-sensitive external claims against primary or official sources before relying on them.

## Lifecycle

Keep a note only while its evidence is current, its local evidence paths exist, and it contributes context not captured more clearly elsewhere. Remove completed plans, point-in-time review results, duplicates, and superseded decisions instead of marking them historical.
