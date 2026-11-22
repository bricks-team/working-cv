# Markdown and route metadata

- Reviewed: 2026-10-28

### Sources

- [TanStack route loading and error recovery](https://tanstack.com/router/latest/docs/guide/data-loading)
- [TanStack route code splitting](https://tanstack.com/router/latest/docs/guide/code-splitting)

- [react-markdown README and security guidance](https://github.com/remarkjs/react-markdown)
- [TanStack Start routing](https://tanstack.com/start/latest/docs/framework/react/guide/routing)
- [TanStack Router file-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [TanStack Start execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model)

### Adopt

- Invalidate the router when retrying a failed loader. Resetting the error boundary alone does not reload route data.
- Keep workspace authentication in the critical route. Load shared layout through a lazy route file. Keep the SSR fallback in the critical route.

- Render permitted CommonMark elements for CV descriptions and skip raw HTML.
- Keep legal Markdown versions in filenames and render GFM tables consistently.
- Use `HeadContent` and the route's `head` for titles, descriptions, and canonical URLs in server-rendered output.
- Public CV loaders own Relay fetchQuery and provide serializable data for both rendering and metadata.
- Use file routes and nearby ignored -components and -hooks folders.
- Router, root document, and generated route-tree files own their respective Start boundaries.

### Do Not Adopt

- Do not permit arbitrary headings, images, embedded content, or raw HTML in user Markdown.
- Do not duplicate file routes with a manual hierarchy registry.
- Keep shared contracts outside routes when their lifetime is independent.
- Do not move folders solely to imitate an example repository.

### Provenance

- External sources establish security and router behavior only.
- The repository owns styling, metadata text, and deployment structure. Do not copy official example code or explanatory text.

### Local Evidence

- `apps/web/e2e/page-design.spec.ts`
- `apps/web/src/routes/-root.test.tsx`
- `apps/web/src/components/resume-markdown.tsx`
- `apps/web/src/components/document-page.tsx`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/routes/$username.tsx`
- `apps/web/src/routes/_workspace.dashboard.tsx`
- `apps/web/src/router.tsx`
- `apps/web/vite.config.ts`
- `apps/web/src/lib/page-metadata.ts`
