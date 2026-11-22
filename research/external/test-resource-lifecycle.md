# Test resource lifecycle

- Reviewed: 2026-11-01

### Sources

- [Vitest test context](https://vitest.dev/guide/test-context)
- [Seokchon testing guidance](https://github.com/storeforminecraft/seokchon/blob/4b75c0f723a75e21301bf5c94f1367304b0ecbf9/documentation/testing.md)

### Adopt

- Create mutable state per test and register cleanup when acquiring a resource.
- Keep domain setup near its tests and assert observable behavior.

### Do Not Adopt

- Do not add another runner, mobile loader, or class hierarchy without a local need.
- Use native Vitest hooks where the configured lint cannot recognize an extended runner.

### Provenance

- Seokchon is private. Apply only its principles. Do not copy its code or text.

### Local Evidence

- `docs/testing.md`
- `apps/server/src/testing/document-test.ts`
- `apps/server/src/graphql/public-deletion.test.ts`
