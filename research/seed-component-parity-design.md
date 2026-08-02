# SEED Component Parity Design

## Review Record

- Reviewed: 2026-08-02
- Scope: every public component in `@working-cv/design-system`, including its typography, dimensions, layout rhythm, visual states, and accessible interaction contract.
- Goal: bring local component defaults into direct visual parity with the corresponding SEED component while retaining local public APIs, primitives, semantic tokens, and product copy.

### Sources

- [SEED React components at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/react/src/components)
- [SEED CSS recipes at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/css/recipes)
- [SEED generated variables at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/css/vars)
- Existing local mapping: `research/seed-component-alignment-review.md`

## Design

### Parity rule

For every local public component, compare its default recipe with the nearest SEED component at the pinned revision. Adopt the matching default font size, line height, weight, dimension, padding, gap, radius, border, color role, state treatment, motion, and responsive behavior. Keep only local token names and implementation primitives; do not import or copy SEED source, runtime packages, token names, branding, or icons.

### Component groups

1. **Field and text entry:** Field, TextField, Textarea, Select, DatePicker, Checkbox, RadioGroup, and Switch share a single label, description, error, control-size, and focus-state scale. The confirmed Field defaults are: 16px medium label, 14px regular supporting text, 8px root rhythm, 10px header gap, 8px footer gap, and 2px header/footer inline alignment.
2. **Actions and feedback:** Button, IconButton, Chip, Badge, Callout, Snackbar, Spinner, Skeleton, Tooltip, Menu, Popover, and Dialog receive exact state, density, and hierarchy comparisons before modification.
3. **Navigation and content representation:** Avatar, EmptyState, SideNavigation, and DatePicker receive exact identity fallback, empty-state, responsive navigation, and calendar-layout comparisons.

### Delivery sequence

1. Record the local-versus-SEED values and behavioral differences for every component in the alignment review.
2. Add a focused regression test for each changed public contract, and verify that it fails before changing production code.
3. Apply parity changes by component group without changing public APIs.
4. Run the component tests after each group, then run `yarn verify`, `yarn test`, and browser checks on representative dashboard, onboarding, public CV, overlay, and dark-mode states.

### Safety and compatibility

- Preserve keyboard behavior, ARIA relationships, focus handling, reduced-motion behavior, and the existing Base UI integration.
- Preserve semantic color roles rather than introducing raw colors or SEED token names.
- Do not force a SEED component into a local product surface with a different task model; document an intentional non-adoption in the alignment review.
- Do not change routes, product copy, encrypted-data behavior, or GraphQL contracts.

### Adopt

- Apply direct SEED default measurements when a corresponding local component exists.
- Treat Field and text-entry controls as one shared hierarchy instead of independently styling each form surface.
- Add regression coverage for every changed interactive or visual contract that can be tested below browser level.

### Do Not Adopt

- Do not copy SEED source, CSS, tokens, assets, or branding.
- Do not add missing components or product flows merely because SEED offers them.
- Do not replace local accessible primitives when parity can be achieved through local recipes.

### Local Evidence

- Public exports: `packages/design-system/src/index.ts`
- Local component recipes and tests: `packages/design-system/src/components`
- Semantic scale and themes: `packages/design-system/tokens/scale.css`, `packages/design-system/tokens/semantic.css`, and `packages/design-system/tokens/dark.css`
- Product consumers: `apps/web/src/app`, `apps/web/src/components`

### Provenance

SEED is Apache-2.0. This work uses the published component behavior and measurements as design evidence only. The implementation remains original working.cv code and retains its own APIs, token names, primitives, and assets.
