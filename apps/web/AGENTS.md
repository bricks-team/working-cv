# Web Workspace Instructions

## Scope

This workspace is `@working-cv/web`, a Vite CSR application using TanStack Router and TanStack Form, deployed as static assets through a Cloudflare Worker. Repository-level instructions in the root `AGENTS.md` also apply.

## Architecture

- Keep server state in GraphQL + Relay. Route pages own queries directly or render a page root that owns the route query; child components declare fragments or receive typed data.
- Access authentication, GraphQL, and D1 through the standalone server HTTP boundary. Do not add database access to this workspace.
- Reuse `@working-cv/design-system` components and `@working-cv/icon` icons before creating local equivalents.
- Update `messages/en.json` and `messages/ko.json` together for user-facing copy and use the generated Paraglide message/runtime modules.
- Access the standalone API through `VITE_SERVER_URL`; this workspace never owns server credentials.

## Browser and GraphQL Contracts

- Keep browser routes in `src/routes/` and use TanStack Router navigation instead of framework-specific links or navigation APIs.
- Co-locate route-only UI under ignored folders prefixed with `-` (for example `routes/dashboard/-components/`, `routes/dashboard/-hooks/`). Keep shared UI in `src/components/`.
- Do not add `"use client"` — this is a Vite CSR app with no React Server Components boundary.
- Keep theme resolution in `src/lib/theme.ts`. Vite injects the blocking bootstrap into `index.html`;
  `ThemeProvider` only owns runtime preference changes. Prefer `ScriptOnce` with the same script body
  if the app later adopts TanStack Start SSR.
- Keep forms headless and typed with TanStack Form; compose them with the shared design-system controls.
- Run `yarn relay` after changing GraphQL operations, fragments, or the server schema.
- Do not manually edit `src/__generated__/**` or `../server/schema.graphql`.
- The API remains a standalone server deployment. Browser requests must use credentials and the configured CORS boundary.

## Verification

Keep tests compact and risk-based. Prioritize unit tests for route authentication decisions,
credentialed direct-API requests and CORS/session boundaries, API URL resolution, absolute
post-authentication callbacks, URL safety, and Relay serialization. Avoid tests that only restate
route delegation, test-runner discovery, basic rendering, unreachable internal states, or
framework behavior.

Run from the repository root:

- `yarn workspace @working-cv/web test` for web unit and component tests.
- `yarn workspace @working-cv/web typecheck` for Relay generation and TypeScript.
- `yarn workspace @working-cv/web build` for production-build-sensitive changes.
- `yarn workspace @working-cv/web build:cloudflare` for runtime, routing, configuration, or deployment changes.
- `yarn test:e2e` for authentication, onboarding, dashboard, public CV, locale, or theme workflows.
- `yarn lint` after frontend changes.
