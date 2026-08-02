# SEED Component Alignment Review

## Review Record

- Reviewed: 2026-08-02
- Scope: every exported `@working-cv/design-system` component, its nearest SEED Design counterpart, intended interaction model, and adoption boundary.

### Sources

- [SEED React component source at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/react/src/components)
- [SEED React component documentation at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/docs/content/react/components)
- [SEED CSS recipes at `f935895`](https://github.com/daangn/seed-design/tree/f935895d02bfb1c19a8cab3ad30721ce553dc5e4/packages/css/recipes)

## Component Mapping

| Local component      | SEED evidence                         | Intended UX and use boundary                                                                                                                                                        | Decision and local evidence                                                                                                   |
| -------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Avatar               | Avatar, IdentityPlaceholder           | Identify a person or account; retain a readable fallback when an image fails. Do not use as generic decoration.                                                                     | Adopted. `components/avatar/avatar.tsx`; keep current fallback and image-failure tests.                                       |
| Badge                | Badge                                 | Compact, non-interactive property/status label; truncate rather than distort dense lists. Do not use as a selectable filter.                                                        | Adopt truncation review for CV tags. `components/badge/badge.tsx`, `components/cv-view.tsx`.                                  |
| Button / IconButton  | ActionButton                          | One clear action; icon-only controls require an accessible name; visual weight must reflect action risk. Do not use links for mutations.                                            | Adopted. `components/button/button.tsx`; preserve separate `Button.Link`.                                                     |
| Callout              | Callout                               | Persistent, important contextual information with title, description, icon, and optional link anatomy. Do not use for transient save confirmation.                                  | Adopted. `components/callout/callout.tsx`; use Snackbar for completed mutations.                                              |
| Checkbox             | Checkbox                              | Independent multi-select choices. Do not use for an immediate binary setting.                                                                                                       | Keep. `components/checkbox/checkbox.tsx`.                                                                                     |
| Chip                 | Chip, ActionChip, ControlChip         | Represent entered/selected values or compact controls; choose button, toggle, or radio semantics explicitly. Do not use a static badge as a control.                                | Adopted. `components/chip/chip.tsx`; retain CV links as links.                                                                |
| DatePicker           | DatePicker                            | Choose a calendar date where formatting and invalid dates require guided input. Do not use for month-only CV employment dates.                                                      | Keep local picker; current month text fields remain deliberate. `components/date-picker`.                                     |
| Dialog               | Dialog, ResponsiveDialog, AlertDialog | Focused rich content or a form; use alert confirmation for destructive confirmation, not a generic dialog.                                                                          | Keep Base UI dialog and `ConfirmModal`; evaluate responsive composition only when a real mobile form needs it.                |
| EmptyState           | ContentPlaceholder, ResultSection     | Explain an empty collection and offer one next action. Do not make it look like failed loading.                                                                                     | Adopted. `components/empty-state/empty-state.tsx`; keep action optional.                                                      |
| Field                | Field, Fieldset                       | Separate label/header, control, and footer feedback; group related controls with a fieldset. Do not put help and validation error in the same undifferentiated line.                | Adopted in PR #206. `components/field/field.tsx`; Header/Footer slots now support the contract.                               |
| Menu                 | Menu                                  | A short list of related actions from a trigger; group related actions and expose trigger state to assistive technology. Do not use for primary navigation.                          | Keep. `components/menu/menu.tsx`; dashboard account menu is the intended use.                                                 |
| Popover              | Float, HelpBubble                     | Contextual non-modal detail tied to a control. Do not use for long content or mandatory decisions.                                                                                  | Keep. `components/popover/popover.tsx`; prefer Dialog for editing flows.                                                      |
| RadioGroup           | RadioGroup, RadioGroupField           | One mutually exclusive choice with an explicit group label. Do not use for an immediate preference toggle.                                                                          | Keep. `components/radio-group/radio-group.tsx`.                                                                               |
| Select               | Select                                | Choose one option from a list; group related options with a visible label and automatic inter-group divider. Do not use for free-form tag creation.                                 | **P1 adopt:** style local Group and GroupLabel slots and retain semantic grouping. `components/select/select.tsx`.            |
| SideNavigation       | SideNavigation, NavigationMenu        | Persistent desktop section navigation with a responsive compact/mobile form and clear current-page state. Do not use as a modal confirmation container.                             | Adopted. `components/side-navigation/side-navigation.tsx`, dashboard shell.                                                   |
| Skeleton             | Skeleton, ContentPlaceholder          | Preserve the measured geometry of imminent content during loading; never use an oversized generic block when the final structure is known.                                          | Adopted. `components/skeleton/skeleton.tsx`, dashboard skeleton.                                                              |
| Snackbar             | Snackbar                              | Brief outcome feedback after a completed action; pause dismissal during interaction and avoid overlap with fixed UI. Do not use for blocking errors or required decisions.          | **P1 adopt:** add an explicit overlap anchor only where dashboard fixed controls need it. `components/snackbar/snackbar.tsx`. |
| Spinner              | LoadingIndicator, ProgressCircle      | Indicate a short, indeterminate operation inside the affected control. Use progress when amount complete is known.                                                                  | Keep. `components/spinner/spinner.tsx`.                                                                                       |
| Switch               | Switch                                | Immediate binary setting; the label must describe the resulting setting, and a separate description explains reach or consequence. Do not use to defer an action that needs review. | Adopted. `components/switch/switch.tsx`, dashboard publication control.                                                       |
| TextField / Textarea | TextField, FieldButton                | Direct text entry; pair with Field label and footer feedback. Use FieldButton for a value that opens another picker rather than pretending it is editable text.                     | Adopted. `components/text-field`; apply Field header/footer in form migrations.                                               |
| Tooltip              | HelpBubbleTooltip                     | Brief supplementary explanation for an otherwise understandable control. Do not hide required instructions, validation, or primary labels in a tooltip.                             | Keep. `components/tooltip/tooltip.tsx`.                                                                                       |

## Prioritized Improvements

## Concrete parity measurements

| Component family                                      | Local default → SEED default                                                                | Decision                                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Field                                                 | Label 14px → 16px; root gap 6px → 8px; header gap 8px → 10px                                | Adopted in `a80b86f`.                                                                                                        |
| TextField / Textarea                                  | Medium control 36px / 12px inline padding → 40px / 14px; textarea 12×10px padding → 14×12px | Adopt in the form-control task.                                                                                              |
| Select                                                | Trigger 36px → 40px; 12px / 32px asymmetric padding → 14px inline; popup cap 288px → 480px  | Adopt in the form-control task.                                                                                              |
| Checkbox / Radio                                      | 16px marker → 20px marker; radio group gap 8px → 4px                                        | Adopt in the form-control task.                                                                                              |
| Switch                                                | Track geometry matches; wrapper gaps 8/8/8px → 6/8/10px by size                             | Adopt in the form-control task.                                                                                              |
| Button / IconButton                                   | Local 28–48px scale → SEED 32/36/40/52px; icon buttons currently force 44px at medium+      | Adopt in the action-control task.                                                                                            |
| Badge / Chip                                          | Pill 20/24px badges and 28/32px chips → SEED rounded 20/24px badges and 32/36/40px chips    | Adopt in the action-control task.                                                                                            |
| Avatar                                                | 24/32/36/40px → SEED 20/24/36/42/48/56/64/80/96/108px                                       | Add compatible sizes and fallback treatment only where current consumers need them.                                          |
| Callout                                               | 48px / 14px radius / 21px line-height → 50px / 10px radius / 19px line-height               | Adopt measured layout without copying SEED slot implementation.                                                              |
| Skeleton                                              | Local 6px/14px rounded values → literal 8px/16px                                            | Adopt.                                                                                                                       |
| Snackbar                                              | Top, 356px, 10px radius, 8×12px → bottom, 560px, 8px radius, 10×10px                        | Adopt geometry and safe-area placement; retain local tokenized stacking.                                                     |
| Menu                                                  | Unbounded width → 200/240px and 480px scroll cap; 14px radius → 20px                        | Adopt while retaining local overlay layering.                                                                                |
| SideNavigation                                        | Primary dimensions match; 44px trigger → 40px, add gap transition and mask                  | Adopt.                                                                                                                       |
| Dialog                                                | 384/512/672px product dialog → 272px SEED content dialog                                    | Keep local wider editor variants as an intentional product constraint; adopt only shared radius/motion where non-disruptive. |
| DatePicker / Spinner / EmptyState / Popover / Tooltip | No matching SEED recipe at the pinned revision                                              | Keep as documented local extensions until primary evidence exists.                                                           |

1. **Select group treatment (P1):** local group primitives currently pass through Base UI without visual group labels or separators, unlike SEED's explicit group structure. Add styled wrappers and a regression test. This improves scanability when grouped selects are introduced and preserves semantics now.
2. **Snackbar overlap contract (P1):** local Snackbar already pauses on focus/hover, matching SEED's interaction principle. Add a small opt-in overlap anchor only after a concrete fixed-control collision is identified; do not add a global abstraction pre-emptively.
3. **Field composition migration (P1):** the new Header/Footer slots should migrate any form that needs supporting text or validation hierarchy. Do not mechanically wrap every simple one-field form.
4. **Responsive dialogs and side panels (P2):** maintain the current dashboard mobile drawer because it already follows the established SideNavigation contract. Add a generalized responsive dialog only when an actual editing workflow exposes a mobile friction.
5. **Content placeholder visual media (P3):** do not add illustrations to empty states without a real asset and a verified task benefit.

### Adopt

- Use SEED's explicit group-label and inter-group separation model for local Select option groups.
- Retain the Header/Control/Footer field composition for form labels, guidance, and validation feedback.
- Preserve the existing local accessible interaction primitives and semantic tokens while using the mapping table to prioritize improvements.

### Do Not Adopt

- Do not copy SEED source code, CSS recipes, token names, branding, icons, or runtime dependencies.
- Do not introduce generic responsive dialog, snackbar overlap, or empty-state illustration abstractions before a local product flow demonstrates the need.
- Do not treat badges, chips, switches, tooltips, or dialogs as interchangeable controls; retain the explicit use boundaries in the mapping table.

### Local Evidence

- Component exports: `packages/design-system/src/index.ts`
- Accessibility and interaction tests: `packages/design-system/src/components/select/select.test.tsx`, `packages/design-system/src/components/field/field.test.tsx`
- Current product use: `apps/web/src/app/(protected)/dashboard/_components`, `apps/web/src/components/cv-view.tsx`
- Existing SEED research: `research/product-design-references.md`, `research/seed-dashboard-publication-review.md`, and `research/side-navigation-padding.md`

### Provenance

SEED is Apache-2.0. This review adopts behavior and accessibility intent only. The resulting implementation remains local to working.cv and uses its own component APIs, semantic tokens, and icon set.
