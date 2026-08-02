# Storybook Workspace Instructions

## Scope

This workspace is `@working-cv/storybook`, the component explorer for `@working-cv/design-system`. Repository-level rules in the root `AGENTS.md` also apply here.

## Story Contracts

- Keep catalog stories under `docs/storybook/stories/**`; component behavior remains tested in `packages/design-system/src/**`.
- Import components from `@working-cv/design-system` through its public entrypoint rather than duplicating component implementations.
- Keep global decorators deterministic and clean up document-level mutations such as `data-theme` after each story.
- Cover meaningful variants, states, and light/dark behavior. Use controls for public props, not internal implementation details.
- Do not add application routing, Relay, authentication, or product business logic to stories.
- Preserve the Tailwind Vite integration and update the iframe chunk warning limit only with measured build evidence.

## Verification

Run commands from the repository root:

- `yarn workspace @working-cv/storybook build` for Storybook configuration, decorators, and stories.
- `yarn workspace @working-cv/design-system test` when a story accompanies component behavior changes.
- `yarn lint` after changing Storybook files.
