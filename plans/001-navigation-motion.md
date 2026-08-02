# 001 — Polish navigation motion

- **Status**: DONE
- **Commit**: 85e266c
- **Severity**: MEDIUM
- **Category**: Performance, interruptibility & timing
- **Estimated scope**: 10 files, 60 lines

## Problem

The shared page entrance used Motion's shorthand `y` values, while the navigation transitioned layout properties that did not need to animate. The mobile drawer also inherited the generic easing curve.

```tsx
/* apps/web/src/lib/animations.ts:9 — before */
initial: { opacity: 0, y: 4 },
animate: { opacity: 1, y: 0 },
```

```tsx
/* packages/design-system/src/components/side-navigation/side-navigation.tsx:232 — before */
transition - [margin, opacity, transform];
```

```tsx
/* apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx:134 — before */
transition-transform duration-normal ease-[var(--easing-standard)]
```

## Target

Use explicit transform values for shared entrances, exact visual-property transitions for SideNavigation labels/items, and a drawer-specific curve for the mobile panel.

```tsx
initial: { opacity: 0, transform: "translateY(4px)" },
animate: { opacity: 1, transform: "translateY(0)" },
```

```tsx
/* target */
transition-[opacity,transform]
ease-[var(--easing-drawer)]
```

The drawer token is exactly `cubic-bezier(0.32, 0.72, 0, 1)`. Reduced motion uses `transition: none` and `duration: 0ms` while preserving focus and visibility.

## Repo conventions to follow

- Motion tokens live in `packages/design-system/tokens/scale.css` and are exposed from `semantic.css` and `dark.css`.
- Existing component motion uses `duration-normal`, `ease-[var(--easing-standard)]`, and `motion-reduce:transition-none`.
- The nearest correct exemplar is `packages/design-system/src/components/dialog/dialog.tsx:48`, which uses exact transform/opacity properties and reduced-motion handling.

## Steps

1. Change `fadeIn` to explicit `transform` strings and update its contract test.
2. Add `--easing-drawer: cubic-bezier(0.32, 0.72, 0, 1)` to the scale and theme aliases.
3. Remove `margin`, `gap`, `padding`, and `right` from avoidable SideNavigation transitions while keeping the root width layout transition.
4. Apply `ease-[var(--easing-drawer)]` and `motion-reduce:duration-0` to the mobile dialog panel.
5. Add unit and E2E coverage for drawer reopen and reduced-motion behavior.
6. Run the full quality gates and inspect the UI at normal and slow playback.

## Boundaries

- Do not change server, GraphQL, database, or generated files.
- Do not add dependencies or persistent `will-change` hints.
- Do not add motion to keyboard navigation or frequent hover interactions.
- Do not remove the root width transition or the collapsible content height behavior; both communicate real layout/state changes.

## Verification

- **Mechanical**: `yarn lint`, `yarn test`, `yarn typecheck`, and `yarn test:e2e apps/web/e2e/critical-workflows.spec.ts` all exit 0.
- **Feel check**: open and close the mobile drawer, reopen it before the first transition settles, and confirm it retargets from its current position without a jump. Set playback to 10% and confirm the panel follows the drawer curve. Toggle reduced motion and confirm the panel appears without positional movement while focus containment remains intact.
- **Done when**: all tests pass, the drawer uses the dedicated token, no avoidable layout properties remain in SideNavigation visual transitions, and the prototype surface has been removed.
