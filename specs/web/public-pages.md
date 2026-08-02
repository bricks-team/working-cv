# Public Pages

## Target

Expose the marketing home page, login page, legal pages, and public CV pages
without requiring authentication.

## Context

- Home: `apps/web/src/app/(public)/page.tsx`.
- Login: `apps/web/src/app/(public)/login/page.tsx`.
- Public CV: `apps/web/src/app/(public)/[username]/page.tsx`.
- Legal content: `apps/web/src/content/legals`.

## Contract

- Public CV pages load only the explicit `publicSnapshot` by username and render the CV content the user chose to publish.
- A username without a public snapshot renders the route-specific not-found state.
- Login stays accessible even when protected routes redirect unauthenticated users.
- Legal pages render localized static content.
- The root layout loads the pinned Pretendard Variable `v1.3.9` dynamic-subset stylesheet through a link and uses the shared sans token on every route.
- The root layout preconnects to the stylesheet origin. System fallbacks keep content readable if the CDN is slow or unavailable.
- Home and login content remain vertically and horizontally centered in the available viewport across mobile and desktop sizes.
- Public actions use the shared control scale and design-system variants; route links rendered through Button preserve anchor semantics.

## Done

- Public pages remain reachable from a signed-out browser session.
- Missing usernames produce the route-specific not-found state.
- Font loading, shared layout changes, and authenticated-shell changes do not move public content to the top edge or introduce a duplicate header.

## Verification

- Run `yarn lint`.
- Manually check `/`, `/login`, `/legals/privacy`, `/legals/terms`, and one
  known or intentionally missing username path.
- Compare home and login at mobile and desktop viewport sizes after global typography or shell changes.
- On font-delivery changes, capture cold-cache, warm-cache, and blocked-CDN runs. Cumulative layout shift must remain at or below 0.1; calibrate fallback metrics if font swapping exceeds that budget.
