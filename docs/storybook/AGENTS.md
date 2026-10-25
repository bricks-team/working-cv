# Storybook guidance

This workspace owns component examples for the design system.

- Put stories in `docs/storybook/stories`. Keep component behavior tests in the design-system package.
- Import components from the public `@working-cv/design-system` entry point.
- Restore document state changed by global decorators, including `data-theme`, after each story.
- Show meaningful variants, states, and light and dark themes.
- Do not expose implementation details as controls.
- Do not add routing, Relay, authentication, or application business logic.
