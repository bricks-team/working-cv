# Storybook guidance

- Put stories in `docs/storybook/stories`. Keep component behavior tests in the design-system package.
- After each story, restore the document state that global decorators changed, including `data-theme`.
- Show meaningful variants, states, and light and dark themes.
- Do not expose implementation details as controls.
