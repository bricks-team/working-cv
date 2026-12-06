# working.cv design

The CV is the primary content. Use typography, spacing, contrasting backgrounds, and thin separators to show how content is grouped.
Source and tests define exact values and behavior.

Use semantic tokens. Before adding a local color, size, shadow, or duration, check whether it needs a shared meaning.

## Color and surfaces

- `background-layer` is the default document and form surface.
- `background-layer-elevated` is for floating menus and dialogs.
- `background-neutral` separates navigation and supporting regions.
- Hover, pressed, selected, and selected-pressed states use distinct semantic tokens.
- Foreground tokens distinguish body text, supporting text, placeholders, and disabled content.
- Stroke tokens distinguish controls, separators, and focus.

Dark themes must distinguish canvas, panels, inset surfaces, borders, and skeletons.
Public CVs default to a white document surface. Owners can choose a different background.

## Typography

Use `title` for public page titles and `heading` for workspace panel titles.
Keep public CV body text at 14px or larger.
Distinguish values from placeholders by color, not size or weight.
Narrow screens use 16px input text to prevent iOS zoom.

Use the spacing scale. Reserve half steps for visual alignment.

## Interaction and layout

Use the shared design system before adding equivalent application UI.
Distinguish applicable default, hover, pressed, focus-visible, disabled, and selected states.
Give icon-only buttons accessible names. Loading buttons retain size and prevent duplicate actions.
Inputs use layer backgrounds, semantic borders, focus rings, and shared heights.
Dialogs contain focus, support safe Escape dismissal, and restore focus to their exact trigger.
Show completed actions in snackbars. Show actionable errors near their operation.
Reduced motion removes unnecessary transitions without hiding content.
Form triggers remain static. Keep color feedback available under reduced motion.
Public information and explore pages share the application header, content width, and title spacing.

Public CVs use one document flow, a consistent left edge, and a maximum width of 56rem.
Stack columns before reducing text size on narrow screens.
The document scrolls vertically. Navigation stays fixed to the viewport. Mark the current entry with `aria-current="page"`.
Link, experience, and project editors use dialogs above their lists. Retain unsaved local drafts and distinguish destructive actions.
Use borders and tonal changes for structure. Use shadows only for actual elevation.

## Dates and loading

Document dates use `YYYY-MM`.
Experience lines and displayed durations include both endpoint months. For ongoing experience, the ending month is the current UTC month.
A future ongoing experience remains in the CV but has no timeline entry.
A position that starts and ends in the same month spans one month on the chart.
Year labels sit at January boundaries. The first year has no internal separator.
If a certificate has no expiration date, show only its issue month.

Skeletons follow the actual responsive layout.
Profile, settings, and login previews share effect-free structures protected by `inert` and `aria-hidden`.
List and public CV skeletons use representative content because their lengths vary.
Initial workspace authentication can show a full shell placeholder. Later page loading replaces only the content panel.
Announce loading with a separate status. Do not add artificial loading to static pages.
Follow [quality](docs/QUALITY.md) for browser verification.
