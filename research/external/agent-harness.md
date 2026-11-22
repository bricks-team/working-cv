# Agent navigation harness

- Reviewed: 2026-08-10

### Sources

- [OpenAI Harness engineering](https://openai.com/index/harness-engineering/)
- [Andrej Karpathy LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)

### Adopt

- Use root guidance to find shared rules and workspace guides. Put local structure and checks in workspace guides.
- Link to details from the guide that readers use first. Treat source, tests, and configuration as the final evidence.
- Keep durable source interpretation near its local evidence.
- Verify isolated applications through DOM inspection, screenshots, and actual interaction.
- Require intent, publication scope, verification, and recovery evidence in pull requests. Remove stale tests and documents.

### Do Not Adopt

- Do not add a separate agent orchestration layer or a generated index of all code.
- Do not copy external text, code, taxonomies, names, or brands.
- Keep completed plans and dated status reports outside product documentation.

### Provenance

- Apply principles only. Do not reproduce examples or brand assets.
- The original review used the public OpenAI page and Karpathy gist on 2026-08-08.

### Local Evidence

- `AGENTS.md`
- `apps/server/AGENTS.md`
- `apps/web/AGENTS.md`
- `docs/README.md`
- `research/README.md`
- `docs/QUALITY.md`
- `.github/pull_request_template.md`
