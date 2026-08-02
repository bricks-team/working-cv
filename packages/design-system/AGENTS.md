# Design System Package Instructions

## Scope

This workspace is `@working-cv/design-system`, the shared component and design-token package. Repository-level rules in the root `AGENTS.md` also apply here.

## Component Contracts

- Treat the repository-level `DESIGN.md` and the token files under `tokens/` as the visual contract.
- Prefer Base UI primitives for behavior that requires focus management, keyboard navigation, dismissal, or positioning.
- Keep components application-agnostic. Do not import application runtimes, Relay, application messages, routes, or business logic.
- Use semantic tokens instead of hard-coded product colors. Preserve the `[data-theme="dark"]` theme contract.
- Forward relevant DOM props and refs, provide visible focus states, and preserve accessible names and keyboard behavior.
- Reuse existing variants and composition patterns before adding new component-specific APIs.

## File Pattern

For a new component, add its implementation and `index.ts`, then export it from `src/index.ts`. Add a colocated test only when it protects interaction, accessibility, a complex state transition, or a public contract. Add catalog stories under `docs/storybook/stories`. Use kebab-case paths and PascalCase component names.

Do not add incidental comments. Document only non-obvious public compatibility or accessibility invariants with JSDoc.

## Verification

Prioritize tests for user interaction, accessibility, disabled and error states, complex transitions, and intentional public contracts. Do not test basic children rendering, CSS class lists, native prop forwarding, or third-party primitive behavior unless the wrapper changes that contract.

Run commands from the repository root:

- `yarn workspace @working-cv/design-system test` for component and token tests.
- `yarn workspace @working-cv/design-system typecheck` for the public TypeScript API.
- `yarn workspace @working-cv/storybook build` when changing stories, tokens, decorators, or visual integration.
- `yarn lint` after every frontend change.
