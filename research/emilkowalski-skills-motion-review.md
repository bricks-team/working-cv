# Emil Kowalski Skills Motion Review

## Review Record

- Reviewed: 2026-07-28
- Scope: animation audit, navigation motion, shared page entrances, accessibility, and performance
- Method: primary repository documentation and current local UI sources

### Sources

- [emilkowalski/skills](https://github.com/emilkowalski/skills)
- [animation-vocabulary](https://github.com/emilkowalski/skills/blob/main/skills/animation-vocabulary/SKILL.md)
- [improve-animations](https://github.com/emilkowalski/skills/blob/main/skills/improve-animations/SKILL.md)
- [review-animations](https://github.com/emilkowalski/skills/blob/main/skills/review-animations/SKILL.md)

### Local Evidence

- `apps/web/src/lib/animations.ts`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`

## Skills reviewed

`animation-vocabulary`, `apple-design`, `emil-design-eng`, `find-animation-opportunities`, `improve-animations`, `pick-ui-library`, `prototype`, and `review-animations`.

### Adopt

- Use ease-out for entrances and a dedicated drawer curve for spatial movement.
- Prefer transform and opacity for visual motion; keep layout transitions only where changing layout is the component contract.
- Keep UI motion under 300ms where practical and use reduced-motion fallbacks.
- Make rapid transitions retargetable with CSS transitions rather than restarting keyframes.
- Use a three-variant isolated prototype for a meaningful visual choice.
- Keep the installed `motion` dependency; the task does not need a new UI or motion package.

### Do Not Adopt

- Do not add bounce to a daily-use dashboard navigation toggle.
- Do not animate keyboard-driven navigation or frequent hover states.
- Do not copy external token names, source code, branding, or APIs.
- Do not add a new dependency when the existing design system and `motion` package cover the behavior.

### Provenance

The external repository is used as behavioral guidance only. Values and implementation remain local to this repository's token and component conventions. +

## Opportunity sweep

| #   | Location                                                                     | Today                                                                   | Purpose                     | Frequency       | Suggested motion                                                                                                                                              |
| --- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx:134` | Mobile navigation enters directionally but uses the shared easing curve | Spatial consistency         | Occasional      | Use `transform` with `cubic-bezier(0.32, 0.72, 0, 1)` over the existing 200ms drawer budget; preserve reduced-motion by setting transition duration to `0ms`. |
| 2   | `apps/web/src/lib/animations.ts:9`                                           | Shared page entrance uses Motion `y` shorthand                          | Preventing a jarring change | Rare/page entry | Use `transform: translateY(4px)` to `transform: translateY(0)` with the existing 350ms ease-out; keep reduced motion immediate.                               |

### Rejected candidates

- SideNavigation hover backgrounds — rejected because they are tens of times per day and already have fast color feedback; movement would add noise.
- SideNavigation root width — retained as the layout contract because the editor must reclaim the navigation width; removing it would make the collapsed state spatially misleading.
- Keyboard navigation focus changes — rejected because keyboard-initiated actions are high frequency and should remain immediate.
- Spinner and skeleton loops — rejected because their motion is functional loading feedback and was already aligned with their dedicated component contracts.

### Verdict

This is a crisp daily-use dashboard and needs a small amount of purposeful motion. The highest-leverage seams are the mobile drawer's spatial story and the shared page entrance's explicit transform path; adding more decorative movement would make the product slower rather than better.

## Final diff review

| Before                                               | After                                                    | Why                                                                                      |
| ---------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `initial: { opacity: 0, y: 4 }`                      | `initial: { opacity: 0, transform: "translateY(4px)" }`  | Makes the composited motion path explicit and avoids shorthand ambiguity.                |
| `transition-[margin,opacity,transform]`              | `transition-[opacity,transform]`                         | Removes avoidable layout-property animation from collapsed group labels.                 |
| `transition-[padding,background-color]`              | `transition-colors`                                      | Keeps frequent item feedback immediate and avoids padding interpolation.                 |
| `ease-[var(--easing-standard)]` on the mobile drawer | `ease-[var(--easing-drawer)]`                            | Gives the occasional directional panel a dedicated spatial curve.                        |
| `motion-reduce:transition-none` only                 | `motion-reduce:transition-none motion-reduce:duration-0` | Ensures the dialog's inherited duration cannot leave a reduced-motion transition active. |

### Verdict

Approve. No feel-breaking `ease-in`, scale-zero entrance, `transition: all`, or unbounded persistent `will-change` was introduced. The root width and collapsible content transitions remain as documented layout contracts; the new drawer behavior is covered by focused and full E2E tests.
