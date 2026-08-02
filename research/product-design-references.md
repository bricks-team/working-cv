# Product Design References

## Review Record

- Reviewed: 2026-07-27
- Scope: typography delivery, control sizing, navigation, feedback surfaces, modal editing, accessibility, and engineering documentation
- Method: primary documentation and official repositories only

## SEED Design System

### Sources

- [Documentation index](https://seed-design.io/llms.txt)
- [Side navigation block](https://seed-design.io/llms/react/blocks/side-navigation.txt)
- [Action Button](https://seed-design.io/llms/react/components/action-button.txt)
- [Callout](https://seed-design.io/llms/react/components/callout.txt)
- [Reviewed Side Navigation source](https://github.com/daangn/seed-design/tree/dd7a7526e12afd68ecec53fd913adfe9536c8bd8/packages/react/src/components/SideNavigation)
- [Reviewed Side Navigation recipe](https://github.com/daangn/seed-design/blob/dd7a7526e12afd68ecec53fd913adfe9536c8bd8/packages/qvism-preset/src/recipes/side-navigation.ts)
- [Avatar component documentation](https://seed-design.io/react/components/avatar)

Reviewed on 2026-07-26 against Seed React v2.0 documentation and the pinned repository commit `dd7a7526e12afd68ecec53fd913adfe9536c8bd8`.

### Adopt

- Define component behavior through semantic roles and explicit interaction states rather than isolated colors.
- Keep hover, pressed, selected, and selected-pressed states distinguishable.
- Give navigation a stable desktop rail, a mobile-only top bar, centered icon geometry, and accessible current-page state.
- Keep action labels bold without making typography visually heavy; icon-only actions require an accessible name.
- Separate feedback content into title, description, and link anatomy so hierarchy survives localization and multiline copy.
- Keep optional prefix and suffix icon slots independent from the text column; feedback surfaces may remain passive unless an explicit action contract exists.
- Use borderless Callout surfaces with tone-specific weak backgrounds and foregrounds; do not use a stroke as the primary tone signal.
- Match the public Side Navigation slot API, controlled state, responsive collapse, nested navigation, scroll treatment, tone variants, and component geometry.
- Keep an account trigger mounted in the collapsed rail, show the avatar at 36px, hide the account label without hiding the action, and size the menu to the trigger.
- Keep avatar fallback content available when the image fails to load, while hiding duplicate fallback semantics when a meaningful image is available.

### Do Not Adopt

- Do not force the reference's four-size button API onto working.cv's six-size cross-control scale.
- Do not copy Seed's Callout, Notice, or icon package tokens; adapt the content anatomy to working.cv semantic tokens and passive feedback behavior.
- Do not make a reference implementation a runtime dependency.
- Do not adopt SEED token names, branding, icon packages, or package-level runtime dependencies.
- Do not add account-switching UI without a local authenticated account-switching contract.

### Local Evidence

- Navigation behavior: `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- Avatar fallback behavior: `packages/design-system/src/components/avatar/avatar.tsx` and `packages/design-system/src/components/avatar/avatar.test.tsx`
- Dashboard account menu: `apps/web/src/app/(protected)/dashboard/_components/dashboard-navigation-content.tsx` and `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- Navigation tokens: `packages/design-system/tokens/semantic.css`
- Button behavior: `packages/design-system/src/components/button/button.tsx`
- Feedback anatomy: `packages/design-system/src/components/callout/callout.tsx` and `docs/storybook/stories/components/feedback-overlays.stories.tsx`
- Callout contract tests: `packages/design-system/src/components/callout/callout.test.tsx`
- Shared sizing: `packages/design-system/src/recipes/control-size.ts`
- Contract tests: `packages/design-system/src/components/side-navigation/side-navigation.test.tsx` and `packages/design-system/src/components/button/button.test.tsx`

### Provenance

- SEED Design is distributed under the [Apache License 2.0](https://github.com/daangn/seed-design/blob/dd7a7526e12afd68ecec53fd913adfe9536c8bd8/LICENSE). The Side Navigation contract is adapted to local React primitives, semantic token names, icons, and application composition. Modified local source remains independently maintained and records this pinned upstream provenance.

SEED Callout revalidation on 2026-07-26 reviewed the current [Callout component](https://github.com/daangn/seed-design/blob/dev/packages/react/src/components/Callout/Callout.tsx) and [Callout recipe](https://github.com/daangn/seed-design/blob/dev/packages/css/recipes/callout.css). The recipe explicitly sets `border: none` and uses tone-specific weak background and foreground tokens. working.cv adopts that surface decision while preserving its local passive anatomy, compatibility tone alias, and semantic tokens. No Seed source or token names are copied.

SEED SidePanel motion review on 2026-07-28 examined the official [SidePanel component](https://github.com/daangn/seed-design/blob/dev/packages/react/src/components/SidePanel/SidePanel.tsx), [SidePanel recipe](https://github.com/daangn/seed-design/blob/dev/packages/css/recipes/side-panel.css), and [SidePanel documentation](https://github.com/daangn/seed-design/blob/dev/docs/content/react/components/side-panel.mdx).

### Adopt

- Separate panel transform motion from backdrop opacity motion.
- Define explicit enter and exit positions for a directional panel.
- Use a compositing hint for the transform and honor reduced-motion preferences.

### Do Not Adopt

- Do not copy SEED source, token names, timing values, package dependencies, or component API.
- Do not replace working.cv's Base UI Dialog interaction contract.

### Local Evidence

- Mobile panel composition: `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- Modal primitive: `packages/design-system/src/components/dialog/dialog.tsx`
- Interaction contract: `apps/web/src/app/(protected)/dashboard/_components/__tests__/dashboard-shell.test.tsx`

### Provenance

SEED Design is distributed under the [Apache License 2.0](https://github.com/daangn/seed-design/blob/dev/LICENSE). The local implementation adapts the motion behavior independently using existing Base UI and working.cv tokens.

SEED Side Navigation collapse review on 2026-07-28 examined the [official Side Navigation example](https://seed-design.io/react/blocks/side-navigation), its [profile-header block source](https://github.com/daangn/seed-design/blob/dev/docs/registry/react/block/side-navigation-02.tsx), and the [Side Navigation recipe](https://github.com/daangn/seed-design/blob/dev/packages/css/recipes/side-navigation.css). The example conditionally renders the service identity and profile menu only while expanded; the root width, group label, content gap, and trigger position use coordinated state transitions.

### Adopt

- Keep the desktop profile area mounted inside an interruptible transition wrapper so the image and handle can leave smoothly, while keeping the navigation trigger available.
- Coordinate width, opacity, gap, margin, and position transitions with explicit shared easing and reduced-motion fallbacks; make the collapsed profile subtree inert and aria-hidden.
- Prefer interruptible CSS transitions for interactive collapse state changes.

### Do Not Adopt

- Do not copy the SEED block implementation, source structure, token names, or icon package.
- Do not hide the mobile profile menu, which intentionally uses an expanded SideNavigation inside the modal panel.
- Do not add a motion dependency for a CSS-only state transition.

### Local Evidence

- Shared SideNavigation owner: `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- Desktop and mobile composition: `apps/web/src/app/(protected)/dashboard/_components/dashboard-shell.tsx`
- Profile menu: `apps/web/src/app/(protected)/dashboard/_components/dashboard-navigation-content.tsx`
- Existing interaction contracts: `packages/design-system/src/components/side-navigation/side-navigation.test.tsx` and `apps/web/src/app/(protected)/dashboard/_components/__tests__/dashboard-shell.test.tsx`

### Provenance

The SEED Design source is distributed under the [Apache License 2.0](https://github.com/daangn/seed-design/blob/dev/LICENSE). The make-interfaces-feel-better source is [MIT licensed](https://github.com/jakubkrehel/make-interfaces-feel-better/blob/main/LICENSE), and ui-skills is used as review methodology. working.cv adopts only independently implemented behavioral guidance and remains on its existing Tailwind/CSS architecture.

## Interface polish methodology

Reviewed on 2026-07-28 against the current `main` branches of [make-interfaces-feel-better](https://github.com/jakubkrehel/make-interfaces-feel-better) and [ui-skills](https://github.com/ibelick/ui-skills).

### Adopt

- Audit a coherent rendered surface before changing shared primitives.
- Use the local styling system and existing owners instead of introducing a parallel visual system.
- Prefer interruptible CSS transitions for interactive state changes, explicit transition properties, transform/opacity for motion, and reduced-motion fallbacks.
- Verify typography, surfaces, animations, icons, performance, touch targets, and every relevant state instead of reviewing only the default state.

### Do Not Adopt

- Do not treat external review rules as permission to make unsupported visual changes.
- Do not add a motion library or copy external source code for polish work.
- Do not claim a rendered visual improvement from static source inspection alone.

### Local Evidence

- Product surface routes: `apps/web/src/app`
- Local design language: `DESIGN.md`, `specs/web/*.md`, and `packages/design-system/tokens`
- Shared UI owners: `packages/design-system/src/components`

### Provenance

The make-interfaces-feel-better repository is distributed under the [MIT License](https://github.com/jakubkrehel/make-interfaces-feel-better/blob/main/LICENSE). ui-skills is referenced as an audit methodology; its local repository and license are not added as runtime dependencies. No source or token names are copied.

## Cal.com Design System

### Source

- [Official coss repository at reviewed commit](https://github.com/cosscom/coss/tree/b4591e7f73941b8da93724426bd6d6cca46c81e9)

The repository describes coss as Cal.com's design system and emphasizes accessible, composable components built on Base UI. The reviewed commit is AGPL-3.0; working.cv uses it only as behavioral research and copies no code.

### Adopt

- Prefer accessible primitives and composition over bespoke interaction infrastructure.
- Keep professional SaaS editing surfaces dense, restrained, and predictable.
- Use dialogs for focused create and edit tasks while preserving the surrounding list context.
- Let product code own workflows while the design-system package owns reusable primitives and states.

### Do Not Adopt

- Do not copy source code, branding, visual identity, or application-specific flows.
- Do not add components solely to mirror an external catalog.
- Do not trade working.cv's document-first public identity for dashboard density.

### Local Evidence

- Primitive composition: `packages/design-system/src/components/dialog/dialog.tsx`
- Profile link workflow: `apps/web/src/app/(protected)/dashboard/_components/profile-link-dialog.tsx`
- Position and project workflows: `apps/web/src/app/(protected)/dashboard/_components/list-section-editor.tsx`
- Interaction tests: `apps/web/src/app/(protected)/dashboard/_components/__tests__/profile-form.test.tsx` and `apps/web/src/app/(protected)/dashboard/_components/__tests__/list-section-editor.test.tsx`

### Provenance

- The reviewed repository license is [AGPL-3.0](https://github.com/cosscom/coss/blob/b4591e7f73941b8da93724426bd6d6cca46c81e9/LICENSE). No code is copied; only independently implemented behavior is adopted.

## cocso-ui

### Sources

- [Repository](https://github.com/cocso/cocso-ui)
- [Input recipe](https://github.com/cocso/cocso-ui/blob/main/packages/recipe/src/recipes/input.recipe.ts)
- [Select recipe](https://github.com/cocso/cocso-ui/blob/main/packages/recipe/src/recipes/select.recipe.ts)
- [Button recipe](https://github.com/cocso/cocso-ui/blob/main/packages/recipe/src/recipes/button.recipe.ts)
- [Spinner component](https://github.com/cocso/cocso-ui/blob/main/packages/react/src/components/spinner/spinner.tsx)
- [Spinner CSS](https://github.com/cocso/cocso-ui/blob/main/packages/react/src/components/spinner/spinner.module.css)
- [Spinner geometry](https://github.com/cocso/cocso-ui/blob/main/ecosystem/codegen/generated/spinner-geometry.ts)
- [Motion tokens](https://github.com/cocso/cocso-ui/blob/main/packages/baseframe-sources/semantic/motion.yaml)

Reviewed on 2026-07-28 against the repository's `main` branch.

### Adopt

- Use 28/32/36/40px as the compact control height scale.
- Use 12px text for compact inputs and selects, and 14px text for buttons and medium or larger controls.
- Keep input, select, and button padding coordinated with the control height rather than sizing each component independently.
- Use a generated geometry contract for spinner blade count, dimensions, and output size across small, medium, and large indicators.
- Use a slower decorative duration for continuous indicators and retain a reduced-motion fallback.
- Keep the spinner's layout contract separate from animation/compositing hints so the indicator remains predictable inside controls.

### Do Not Adopt

- Do not copy cocso-ui source, token names, generated CSS, colors, or branding.
- Do not replace Base UI behavior or the existing six-size working.cv API with cocso-ui's four-size API.
- Do not copy cocso-ui generated CSS, token names, or runtime package dependencies; map the behavior to working.cv's local motion tokens.

### Local Evidence

- Shared scale: `packages/design-system/src/recipes/control-size.ts`
- Input: `packages/design-system/src/components/text-field/text-field.tsx`
- Select: `packages/design-system/src/components/select/select.tsx`
- Button: `packages/design-system/src/recipes/button.ts`
- Menu: `packages/design-system/src/components/menu/menu.tsx`
- Spinner: `packages/design-system/src/components/spinner/spinner.tsx`, `packages/design-system/src/components/spinner/spinner-geometry.ts`, and `packages/design-system/src/components/spinner/spinner.module.css`
- Motion tokens: `packages/design-system/tokens/scale.css`, `packages/design-system/tokens/semantic.css`, and `packages/design-system/tokens/dark.css`

### Provenance

The repository is used as behavioral and geometry research only. No cocso-ui source or generated assets are copied into working.cv.

## Pretendard

### Source

- [Official v1.3.9 repository snapshot](https://github.com/orioncactus/pretendard/tree/v1.3.9)

### Adopt

- Load the pinned `v1.3.9` Pretendard Variable dynamic-subset stylesheet from the official project's documented jsDelivr path.
- Make `Pretendard Variable` the first sans-serif family and retain Korean and system fallbacks.
- Keep the link in the root layout so public and authenticated routes share typography.
- Preconnect to the stylesheet origin while retaining system fallbacks for cold-cache or CDN-failure rendering.

### Do Not Adopt

- Do not use an unpinned latest URL.
- Do not block rendering on JavaScript font loading.
- Do not remove system fallbacks.

### Local Evidence

- Delivery: `apps/web/src/app/layout.tsx`
- Font token: `packages/design-system/tokens/scale.css`
- Regression tests: `apps/web/src/app/__tests__/layout.test.tsx` and `packages/design-system/tokens/tokens.test.ts`

### Provenance

- Pretendard v1.3.9 is distributed under the [SIL Open Font License 1.1](https://github.com/orioncactus/pretendard/blob/v1.3.9/LICENSE). The official hosted stylesheet is linked; font files are not copied into this repository.

## Decision Matrix

| Concern        | Product Decision                                                             | Authoritative Contract             | Verification                              |
| -------------- | ---------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| Font delivery  | Pinned variable dynamic-subset link with fallbacks                           | `specs/web/public-pages.md`        | Root layout and token tests               |
| Control sizing | Six semantic sizes at 28, 32, 36, 40, 44, and 48px with 12/14px control text | `specs/packages/design-system.md`  | Component and token tests                 |
| Font weight    | 600 is the maximum named weight                                              | `DESIGN.md`                        | Token test and repository scan            |
| Navigation     | Stable desktop rail; top header only below the desktop breakpoint            | `specs/web/protected-dashboard.md` | Dashboard shell and navigation tests      |
| Create/edit    | Focused profile entries open in a dialog                                     | `specs/web/protected-dashboard.md` | Profile and list editor interaction tests |

## Revalidation Triggers

Revisit the relevant primary source when changing font delivery, public component APIs, navigation geometry, dialog behavior, or the external project's version. Record a new review date and explain whether the local decision changed.

Font delivery review includes cold-cache, warm-cache, and blocked-CDN runs. Metric overrides such as `size-adjust` are added only from measured Korean and Latin fallback comparisons, never estimated by eye.
