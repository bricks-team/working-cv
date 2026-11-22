# working.cv design

The CV is the primary content. Use typography, spacing, contrasting backgrounds, and thin separators to show how content is grouped.
Source and tests define exact values and behavior.

## Owners

| Contract                   | Source                                                   |
| -------------------------- | -------------------------------------------------------- |
| Primitive tokens           | `packages/design-system/tokens/scale.css`                |
| Semantic tokens and themes | `packages/design-system/tokens/semantic.css`, `dark.css` |
| Shared control sizes       | `packages/design-system/src/recipes/control-size.ts`     |
| Component states           | `packages/design-system/src/components`, `src/recipes`   |
| Examples                   | `docs/storybook/stories`                                 |

Use semantic tokens. Before adding a local color, size, shadow, or duration, check whether it needs a shared meaning.

## Color and surfaces

- `background-layer` is the default document and form surface.
- `background-layer-elevated` is for floating menus and dialogs.
- `background-neutral` separates navigation and supporting regions.
- Hover, pressed, selected, and selected-pressed states use distinct semantic tokens.
- Foreground tokens distinguish body text, supporting text, placeholders, and disabled content.
- Stroke tokens distinguish controls, separators, and focus.

Dark themes must distinguish canvas, panels, inset surfaces, borders, and skeletons.
Public CVs retain a near-monochrome document surface.

## Typography

The web shell loads the pinned Pretendard Variable dynamic-subset stylesheet.
The sans stack starts with `Pretendard Variable`, then Pretendard, Korean fallbacks, and system fonts.

| Token           | Size | Purpose                            |
| --------------- | ---- | ---------------------------------- |
| `caption`       | 12px | Metadata and brief supporting text |
| `body-small`    | 14px | Labels and compact controls        |
| `body`          | 16px | Body text and primary content      |
| `heading-small` | 18px | Subsection headings                |
| `heading`       | 20px | Section headings                   |
| `title`         | 24px | Page and document titles           |

Use weights 400, 500, and 600. Keep public CV body text at 14px or larger.
Use `title` for public page titles and `heading` for workspace panel titles.
Public CV appearance settings retain their document-specific typography.

## Sizes and spacing

Use 4px increments for spacing. Use 2px increments only to align elements visually.
Button, IconButton, TextField, and Select triggers share control heights.

| Size      | Height |
| --------- | ------ |
| `xsmall`  | 28px   |
| `small`   | 32px   |
| `medium`  | 36px   |
| `large`   | 40px   |
| `xlarge`  | 44px   |
| `xxlarge` | 48px   |

The default size is `medium`. The size prop sets height, padding, icon size, gap, and typography together.
TextField, Select, Combobox, and Textarea values and placeholders share size and weight 400. Color distinguishes placeholders.
Narrow screens use 16px input text to prevent iOS zoom.
On desktop, `xsmall` inputs use 12px text. Other inputs use 14px text.

## Interaction and layout

Use the shared design system before adding equivalent application UI.
Distinguish applicable default, hover, pressed, focus-visible, disabled, and selected states.
Give icon-only buttons accessible names. Loading buttons retain size and prevent duplicate actions.
Inputs use layer backgrounds, semantic borders, focus rings, and shared heights.
Dialogs contain focus, support safe Escape dismissal, and restore focus to their exact trigger.
Show completed actions in snackbars. Show actionable errors near their operation.
Reduced motion removes unnecessary transitions without hiding content.
Press transforms require `motion-safe`. Buttons support `static` when scaling would distract from document content.
Form triggers remain static. Keep color feedback available under reduced motion.
Public information and explore pages share the application header, content width, and title spacing.
Layout props use inline styles. Use `Flex` without conflicting props when responsive classes own direction, alignment, wrapping, or gaps.

Public CVs use one document flow, a consistent left edge, and a maximum width of 768px.
Stack columns before reducing text size on narrow screens.
Desktop navigation is 240px wide, or 56px when collapsed.
The document scrolls vertically. Navigation stays fixed to the viewport. Mark the current entry with `aria-current="page"`.
Link, experience, and project editors use dialogs above their lists. Retain unsaved local drafts and distinguish destructive actions.
Fast feedback uses 100ms. Standard transitions use 200ms and standard easing.
Use borders and tonal changes for structure. Use shadows only for actual elevation.

## Dates and loading

Document dates use `YYYY-MM`.
A finished experience line ends at the start of its ending month. An ongoing line includes the entire current UTC month.
Future ongoing experience retains its description and has zero line length.
Equal end and start months meet at one boundary without overlap.
Year labels sit at January boundaries. The first year has no internal separator.
The displayed duration counts both the start and end months. The line length uses the month boundaries above.
If a certificate has no expiration date, show only its issue month.

Skeletons follow the actual responsive layout.
Profile, settings, and login previews share effect-free structures protected by `inert` and `aria-hidden`.
List and public CV skeletons use representative content because their lengths vary.
Initial workspace authentication can show a full shell placeholder. Later page loading replaces only the content panel.
Announce loading with a separate status. Do not add artificial loading to static pages.
Follow [quality](docs/QUALITY.md) for browser verification.
