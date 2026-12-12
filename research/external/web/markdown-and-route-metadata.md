# Markdown and route metadata

- Reviewed: 2026-10-28

## Sources

- [TanStack route loading and error recovery](https://tanstack.com/router/latest/docs/guide/data-loading)
- [TanStack route code splitting](https://tanstack.com/router/latest/docs/guide/code-splitting)

- [react-markdown README and security guidance](https://github.com/remarkjs/react-markdown)
- [TanStack Start routing](https://tanstack.com/start/latest/docs/framework/react/guide/routing)
- [TanStack Router file-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [TanStack Start execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model)

## Adopt

A boundary reset alone cannot retry a failed route loader. Public metadata and untrusted Markdown have different trust boundaries.

## Do Not Adopt

Untrusted CV descriptions exclude raw HTML, embedded content, arbitrary headings and images. A second route registry risks divergence.

## Provenance

- External sources establish security and router behavior only.
- The repository owns styling, metadata text, and deployment structure. Do not copy official example code or explanatory text.

## Local Evidence

- `apps/web/src/components/resume-markdown.tsx`
- `apps/web/src/components/document-page.tsx`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/routes/$username.tsx`
- `apps/web/src/routes/_workspace.dashboard.tsx`
- `apps/web/src/routes/-components/workspace-layout.tsx`
- `apps/web/src/router.tsx`
- `apps/web/vite.config.ts`
- `apps/web/src/lib/page-metadata.ts`
