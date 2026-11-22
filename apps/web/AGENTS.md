# Web guidance

This workspace owns the TanStack Start application and its server rendering, Vite build, routes, and form state.
Cloudflare Workers hosts the application.

- Follow the [Relay contract](../../docs/relay.md) for server state and generated operations.
- Keep routes in `src/routes`. Prefix route-specific folders with `-`, such as `-components` or `-hooks`.
- The `_workspace` pathless route owns authentication and persistent navigation for dashboard, insights, and MCP pages.
- Keep page loading boundaries inside that layout. When only search parameters change, do not reload the shared session.
- Access authentication and APIs through `VITE_SERVER_URL`. Do not import database code or server secrets.
- Declare public API addresses in `.env.development` and `.env.production`. Use ignored `.env.local` files for local overrides.
- Reject missing or invalid API addresses before development or build starts.
- Use `@working-cv/design-system` and `@working-cv/icon` for shared UI.
- Run `yarn quality:messages` after catalog changes. The check uses the locales in `project.inlang/settings.json`.
- Read product text through Paraglide APIs.
- `src/lib/theme.ts` owns the first theme paint. `ThemeProvider` owns runtime changes.

After a GraphQL change, run `yarn workspace @working-cv/web relay`.
Verify authentication, onboarding, dashboard, public CV, locale, and theme changes through Aside CLI locally.
Keep the existing Playwright regression tests in GitHub CI.
