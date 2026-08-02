# working.cv Design System

`DESIGN.md` records current product decisions. External evidence and rejected alternatives live in `research/`; implementation contracts live in `specs/`.

## Identity

working.cv is a quiet professional dossier: document-first, restrained, and comfortable for repeated editing and public reading. Hierarchy comes from typography, spacing, semantic surface contrast, and thin rules rather than decoration.

## Source of Truth

| Concern                               | Authoritative implementation                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| Primitive values                      | `packages/design-system/tokens/scale.css`                                                 |
| Semantic roles and component geometry | `packages/design-system/tokens/semantic.css` and `packages/design-system/tokens/dark.css` |
| Shared control sizing                 | `packages/design-system/src/recipes/control-size.ts`                                      |
| Component variants and states         | Component recipes under `packages/design-system/src/recipes`                              |
| Product behavior                      | Specs under `specs/`                                                                      |

Application code uses semantic utilities and tokens. Add or revise a semantic role before introducing an unexplained raw color, dimension, shadow, or duration.

## Color and Surfaces

- `background-layer` is the primary document and form surface.
- `background-layer-elevated` is reserved for floating surfaces.
- `background-neutral` separates navigation or supporting regions.
- `background-transparent-hover`, `background-transparent-pressed`, `background-transparent-selected`, and `background-transparent-selected-pressed` are distinct interaction roles.
- `foreground-neutral`, `foreground-muted`, `foreground-placeholder`, and `foreground-disabled` express content hierarchy.
- `stroke-control`, `stroke-neutral`, `stroke-neutral-muted`, `stroke-neutral-contrast`, and `stroke-focus` express control boundaries and focus.
- Brand and critical roles are used only for action hierarchy and genuine destructive or error states.

Light and dark themes must preserve semantic contrast and state distinction. Public CV surfaces remain predominantly monochrome.

## Typography

The root layout loads the pinned Pretendard Variable dynamic-subset stylesheet. The sans stack begins with `Pretendard Variable`, followed by Pretendard and Korean/system fallbacks.

| Token           | Size | Typical use                              |
| --------------- | ---- | ---------------------------------------- |
| `caption`       | 12px | Metadata and compact supporting text     |
| `body-small`    | 14px | Labels, compact controls, secondary copy |
| `body`          | 16px | Long-form copy and primary body content  |
| `heading-small` | 18px | Subsection headings                      |
| `heading`       | 20px | Section headings                         |
| `title`         | 24px | Page and document titles                 |

Named weights are regular 400, medium 500, semibold 600, and bold 600. No product typography may exceed weight 600. Visible headings should use balanced or intentional wrapping; public CV prose stays at 14px or larger.

## Dimensions and Control Scale

Spacing and geometry use the dimension scale in `packages/design-system/tokens/scale.css`, with a 4px core rhythm and 2px intermediate steps where optical alignment requires them.

All single-line Button, IconButton, TextField, and Select trigger sizes share this scale:

| Size      | Height |
| --------- | ------ |
| `xsmall`  | 28px   |
| `small`   | 32px   |
| `medium`  | 36px   |
| `large`   | 40px   |
| `xlarge`  | 44px   |
| `xxlarge` | 48px   |

Size affects height, horizontal padding, icon size, gap, and text size as one coordinated recipe. `medium` is the default. Inputs and Select controls use 12px text at `xsmall` and `small`, while buttons keep 14px action labels across the compact scale; 14px is also the default from `medium` upward. 16px body text remains reserved for long-form content. Use `xsmall` through `large` for the primary action scale; keep `xlarge` and `xxlarge` for prominent compositions only. Loading buttons reuse the shared `Spinner` primitive at the nearest matching icon size instead of substituting text or a second loading pattern.

## Components and States

Use `@working-cv/design-system` components before creating an application-local equivalent. Every interactive component must define default, hover, pressed, focus-visible, disabled, and selected states where the concept applies. Hover and pressed may be close but must not collapse semantic state roles. Reduced motion removes non-essential transitions without hiding content.

Buttons use `primary`, `secondary`, `outline`, `ghost`, and `critical` variants. Labels use the shared bold token, capped at 600. Icon-only buttons require an accessible name and are reserved for familiar actions with sufficient surrounding context. Loading buttons preserve their measured geometry, expose `aria-busy`, prevent duplicate activation, and show the shared spinner in the control's current color.

Empty content uses the `EmptyState` surface with a concise heading, optional supporting copy, and an optional action. `Callout` follows a passive content anatomy with independent prefix icon, title, description, link, and suffix icon slots; `informative` is canonical while `info` remains a compatibility alias. Critical feedback uses the critical tone and alert semantics; neutral, informative, and warning messages keep caller-provided landmark roles. Route-level error pages use calm recovery copy instead of an inline critical callout.

Inputs and select triggers use layer backgrounds, semantic borders, visible focus rings, disabled roles, and the shared control scale. Dialogs use an overlay, elevated surface, focus containment, Escape dismissal when safe, and trigger focus restoration.

Switches use `small`, `medium`, and `large` sizes with 16/28px, 20/36px, and 24/44px track geometry; the thumb stays inset by 2px and translates by the track-to-thumb delta. Month Picker states use semantic neutral hover, selected, range, disabled, and theme-aware brand roles.

## Layouts

Public home and login content centers within the available viewport without relying on a late client-side measurement. Public CV content remains a single readable document flow, up to 960px wide, and stacks before reducing text size.

The authenticated dashboard uses a 240px expanded desktop side navigation and a 56px collapsed rail. The right content region owns scrolling and must not render a duplicate desktop header; the top header is mobile-only. Current navigation items use `aria-current="page"`, filled icons, centered geometry, and distinct hover, pressed, selected, and selected-pressed roles.

## Editing Workflows

Creating or editing a focused profile entry, including links, positions, and projects, opens a dialog over the list context. Draft values remain local until save; cancel preserves existing data. Closing returns focus to the exact action that opened the dialog. Destructive actions remain explicit and do not share primary styling.

## Motion and Depth

- Fast interaction feedback: 100ms.
- Standard component transitions: 200ms using the standard easing token.
- Animate opacity, transform, and color-like properties only unless a component contract requires measured geometry.
- Select and Menu popups use fast scale/opacity entry and exit; highlighted items and Date Picker cells use fast color transitions to preserve state continuity.
- Use borders and tonal shifts for structure; reserve raised, overlay, and modal shadows for actual elevation.
- Respect `prefers-reduced-motion` for non-essential transitions.
