# Dashboard Density Design

## Goal

Make the dashboard settings experience calmer and more compact by reducing side-navigation
geometry, removing nested card surfaces, and applying one consistent size rhythm across profile,
experience, project, and profile-settings sections.

## Scope

- Reduce expanded and collapsed side-navigation item height and hit area from 36px to 32px.
- Compact the desktop and mobile side-navigation header, wordmark row, user-profile row, avatar,
  and collapse trigger around the same 32px control scale.
- Keep the existing 240px expanded and 56px collapsed navigation widths.
- Apply the same navigation geometry to the dashboard loading skeleton to prevent layout shift.
- Keep one outer dashboard editor panel and remove nested card treatment from editable content.
- Flatten experience and project lists into divider-separated rows on the outer panel surface.
- Flatten the profile-link collection and align profile, experience, project, and settings section
  padding and spacing.
- Preserve the in-progress dark-theme border-token changes and ensure the flatter hierarchy stays
  legible in both themes.

The scope is limited to the authenticated dashboard settings experience. Public CV, login, and
onboarding layouts are unchanged.

## Visual hierarchy

The editor keeps its existing outer rounded container, border, and elevated background as the
single panel boundary. Content inside that panel no longer introduces another rounded background
and border for lists. Repeating rows are grouped through spacing and one-pixel semantic dividers.
Empty states participate in the same content flow instead of appearing as an additional card.

Profile, experience, project, and profile-settings sections use matching outer padding, field
spacing, and section spacing so changing sections does not change the perceived density. Modal
editors keep their existing elevated dialog boundary and behavior.

## Side navigation geometry

Navigation items use a 32px row and hit area in expanded and collapsed states. The 20px item icons
remain unchanged while their inset and label spacing are realigned to the smaller row. The
wordmark and profile rows use the same 32px height, the avatar becomes 28px, and the collapse
trigger becomes 32px. Header padding and the gap between the wordmark and profile are reduced
without changing the expanded or collapsed rail width.

The mobile drawer and dashboard skeleton mirror these measurements. Focus visibility,
`aria-current`, keyboard operation, and collapsed-state semantics remain unchanged. The 32px hit
area is an intentional compact-density exception to the usual 44px touch-target recommendation.

## Tokens and component boundaries

Existing dimension and control-height tokens are used instead of new unexplained pixel values.
Repeated 32px, 28px, padding, and gap values map to the existing dimension scale. Shared
`SideNavigation` owns navigation geometry, while dashboard components own the product-specific
wordmark, user menu, panel, list, and skeleton composition.

No server state, GraphQL operation, form submission, sorting, deletion, dialog, or navigation
behavior changes. Existing dark-mode edits to neutral, muted, control, and strong strokes remain
part of the branch because they support visible hierarchy after nested surfaces are removed.

## Testing and verification

- Update the shared side-navigation contract tests for 32px items and trigger geometry.
- Update dashboard shell and skeleton parity tests where compact header, avatar, item, or trigger
  measurements are intentional contracts.
- Update focused component tests only where they protect the flattened list or profile-link
  structure; do not add tests that merely enumerate styling classes.
- Run design-system tests, web tests, design-system and web typechecks, and repository lint.
- Run the relevant dashboard end-to-end coverage when the local test environment supports it.

## Delivery

Implement on `feat/dashboard-density`, commit only relevant source and test files using scoped
Conventional Commits, open a pull request, wait for required checks, and squash-merge after the
branch is verified and review requirements are satisfied.
