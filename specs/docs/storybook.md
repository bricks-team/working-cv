# Storybook

## Target

Keep component examples available for visual review and design-system QA.

## Context

- Storybook workspace: `docs/storybook`.
- Stories mostly consume `@working-cv/design-system`.
- Static output may exist under `docs/storybook/storybook-static`.

## Contract

- Stories should demonstrate meaningful component states, not placeholder-only
  examples.
- Storybook should import components through package public entry points.
- Generated static output should not be edited manually.

## Done

- Changed UI components have matching story coverage for affected states.
- Storybook remains aligned with current tokens and global styles.

## Verification

- Run the Storybook build or local Storybook when UI visuals change.
- Run `yarn lint` before finishing frontend documentation changes.
