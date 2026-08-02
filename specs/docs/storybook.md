# Storybook

## Target

Keep component examples available for visual review and design-system QA.

## Context

- Storybook workspace: `docs/storybook`.
- Stories mostly consume `@working-cv/design-system`.
- Build output is generated under `docs/storybook/storybook-static`.

## Contract

- Stories demonstrate meaningful component states and light/dark behavior.
- Storybook imports components through package public entry points.
- Generated static output is not edited manually or committed as source.

## Done

- Changed UI components have story coverage when visual states or public composition change.
- Storybook remains aligned with current tokens and global styles.

## Verification

- Run `yarn workspace @working-cv/storybook build` when UI visuals change.
- Run `yarn lint` before finishing frontend documentation changes.
