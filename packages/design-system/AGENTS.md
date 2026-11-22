# Design system guidance

This package owns shared components and tokens. Follow [design](../../DESIGN.md) and `tokens/` for visual contracts.

- Prefer Base UI primitives for focus, keyboard, dismissal, and positioning behavior.
- Do not import application runtime, Relay, product messages, routes, or business logic.
- Use semantic tokens and preserve `[data-theme="dark"]` behavior.
- Preserve DOM props, refs, accessible names, and focus-visible states.
- Put a new component and its `index.ts` in a kebab-case folder. Export the component from `src/index.ts`.
- Test interaction, accessibility, complex state changes, and public API regressions.
- Add meaningful visual states to Storybook.
