# Web Agent Guidance

## Goal

Replace the Next.js-managed block in `apps/web/AGENTS.md` with concise, repository-owned guidance that does not regenerate during `next dev`.

## Configuration

Set `agentRules: false` in `apps/web/next.config.ts`. Next.js 16.3 documents this option as the supported way to disable automatic `AGENTS.md` and `CLAUDE.md` generation.

Remove `apps/web/AGENTS.md` from the Oxfmt ignore list because the file will no longer contain a managed block that conflicts with Markdown formatting.

## Web Guidance

Rewrite `apps/web/AGENTS.md` from an empty file with these sections:

- workspace scope and inheritance from the root guidance;
- GraphQL, Relay, server HTTP, shared UI, localization, and environment boundaries;
- version-matched Next.js documentation and generated-file rules;
- importance-based unit, browser, build, typecheck, and lint verification.

The rewritten file must not contain `BEGIN:nextjs-agent-rules`, `END:nextjs-agent-rules`, or duplicated repository-wide Git and code-style rules.

## Verification

Run `yarn lint`, `yarn workspace @working-cv/web typecheck`, and `yarn workspace @working-cv/web test` from the repository root. Run `yarn test:e2e` so `next dev` starts with the updated configuration, then confirm the managed markers were not reinserted into `apps/web/AGENTS.md`.

Do not commit generated changes to `apps/web/next-env.d.ts` or Relay artifacts unless they are a direct result of a source contract change.
