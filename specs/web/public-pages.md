# Public Pages

## Target

Expose the marketing home page, login page, legal pages, and public CV pages
without requiring authentication.

## Context

- Home route: [`apps/web/src/routes/index.tsx`](../../apps/web/src/routes/index.tsx).
- Login route: [`apps/web/src/routes/login/route.tsx`](../../apps/web/src/routes/login/route.tsx).
- Public CV route: [`apps/web/src/routes/$username.tsx`](../../apps/web/src/routes/$username.tsx).
- Legal routes: [`apps/web/src/routes/legals`](../../apps/web/src/routes/legals).
- Legal content: [`apps/web/src/content/legals`](../../apps/web/src/content/legals).

## Contract

- Public CV pages load only the explicit `publicSnapshot` by username and render the CV content the user chose to publish.
- A username without a public snapshot renders the route-specific not-found state.
- An unexpired previous username redirects to the owner's canonical username before rendering the
  current public snapshot.
- Login stays accessible even when protected routes redirect unauthenticated users.
- Legal pages render static English or Korean content from the Paraglide locale.
- [`apps/web/index.html`](../../apps/web/index.html) loads the pinned Pretendard Variable `v1.3.9`
  dynamic-subset stylesheet and preconnects to its origin. System fallbacks keep content readable
  if the CDN is unavailable.
- Home and login content remain vertically and horizontally centered in the available viewport across mobile and desktop sizes.
- Public actions use the shared control scale and design-system variants; route links rendered through Button preserve anchor semantics.

## Done

- Public pages remain reachable from a signed-out browser session.
- Missing usernames produce the route-specific not-found state.
- Font loading and shared layout changes preserve the centered home and login composition.

## Verification

- Run `yarn lint`.
- Manually check `/`, `/login`, `/legals/privacy`, `/legals/terms`, and one
  known or intentionally missing username path.
- Compare home and login at mobile and desktop viewport sizes after global typography or shell changes.
- On font-delivery changes, capture cold-cache, warm-cache, and blocked-CDN runs. Cumulative layout shift must remain at or below 0.1; calibrate fallback metrics if font swapping exceeds that budget.

## Brand metadata

Static share and icon metadata lives in [`apps/web/index.html`](../../apps/web/index.html) and
[`apps/web/public/`](../../apps/web/public). The Cloudflare build must copy favicon, apple-touch,
and `og-image.png` into `dist/`, and Open Graph image URLs must remain absolute
(`https://www.working.cv/og-image.png`) so crawlers can resolve them.
