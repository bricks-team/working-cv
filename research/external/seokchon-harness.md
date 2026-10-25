# Seokchon harness adaptation

- Reviewed: 2026-10-25

### Sources

- [Testing policy](https://github.com/storeforminecraft/seokchon/blob/896ca63ab400a3dd1ea4ff6ad258e33cffae6c87/documentation/testing.md)
- [Vitest lifecycle](https://vitest.dev/guide/lifecycle)
- [Vitest hooks](https://vitest.dev/api/hooks)

- [Issue delivery](https://github.com/storeforminecraft/seokchon/blob/869e60e63e3552cc2f155da4c6dc354c8c38c82f/documentation/issue-workflow.md)
- [Technical writing](https://github.com/storeforminecraft/seokchon/blob/869e60e63e3552cc2f155da4c6dc354c8c38c82f/documentation/technical-writing.md)
- [Document ownership](https://github.com/storeforminecraft/seokchon/blob/869e60e63e3552cc2f155da4c6dc354c8c38c82f/documentation/documentation-policy.md)
- [Behavior registry](https://github.com/storeforminecraft/seokchon/blob/869e60e63e3552cc2f155da4c6dc354c8c38c82f/specs/registry.json)
- [ASD-STE100](https://asd-ste100.org/)

### Adopt

- Retain tests by distinct owned behavior. Preserve generated-output, parser, and configuration contracts when their risks differ.
- Register cleanup with acquired resources. Restore shared runtime state afterward and select fake clock functions explicitly.
- Enforce focused-case rejection and distinguish execution from compiler coverage.

- Track implementation through issues and a Kanban board. Keep delivery results on GitHub.
- Give each document a contract owner. Keep entry maps short and link source evidence.
- Bind observable behavior clauses to implementation and regression paths.
- Check authored technical prose and preserve exclusions explicitly. Automated checks do not certify complete STE compliance.
- Keep current apps, packages, and workspace guidance; they already express this product's runtime boundaries.

### Do Not Adopt

- Keep this repository's JSX and Node test entries. Do not replace them with mobile-only loaders or an unused affected-test graph.

- Native mobile verification, backend handoff synchronization, account whitelists, wiki transfers, and disabled CI serve another product's constraints.
- Do not add their packages, directory hierarchy, or historical transfer infrastructure without a local consumer.
- Do not copy seokchon source code or document text.

### Provenance

- Read testing guidance at `896ca63ab400a3dd1ea4ff6ad258e33cffae6c87` and the earlier harness at commit `869e60e63e3552cc2f155da4c6dc354c8c38c82f`.
- No repository-wide license was found. Adapt principles with independent scripts and text rather than copying implementation.
- The public ASD site identifies Issue 9. Its PDF returned HTTP 403 during verification.
- Apply documented clarity principles without claiming licensed dictionary validation or complete standard compliance.

### Local Evidence

- `docs/testing.md`
- `apps/web/e2e/public-cv-mobile.spec.ts`
- `apps/web/src/lib/theme.test.ts`

- `docs/issue-workflow.md`
- `docs/technical-writing.md`
- `docs/README.md`
- `specs/README.md`
- `AGENTS.md`
