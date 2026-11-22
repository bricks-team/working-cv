# Storybook guidance

This workspace owns component examples for the design system.

- Put stories in `docs/storybook/stories`. Keep component behavior tests in the design-system package.
- Import components from the public `@working-cv/design-system` entry point.
- After each story, restore the document state that global decorators changed, including `data-theme`.
- Show meaningful variants, states, and light and dark themes.
- Do not expose implementation details as controls.
- Do not add routing, Relay, authentication, or application business logic.
