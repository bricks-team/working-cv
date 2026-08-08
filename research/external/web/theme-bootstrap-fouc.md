# Theme bootstrap without FOUC (Vite CSR + TanStack Router)

- Reviewed: 2026-08-04

### Sources

- [TanStack Router document head management / ScriptOnce](https://tanstack.com/router/latest/docs/guide/document-head-management)
- [shadcn dark mode: TanStack Start](https://ui.shadcn.com/docs/dark-mode/tanstack-start)
- [Dark Mode in TanStack Start with shadcn](https://ramonclaudio.com/posts/tanstack-start-dark-mode/)

### Adopt

- Resolve `localStorage.theme` or `prefers-color-scheme` synchronously before first paint, set
  `document.documentElement.dataset.theme` and `style.colorScheme`, and paint an interim canvas
  background that matches the dark `background-layer` token.
- For this Vite CSR app, inject that bootstrap through Vite `transformIndexHtml` from a shared
  `getThemeBootstrapScript()` helper so the script cannot drift from `ThemeProvider`.
- Keep `ThemeProvider` as the runtime owner for OS preference changes and clear the interim
  background once design-system CSS owns the canvas.

### Do Not Adopt

- Do not rely on React `useLayoutEffect` alone for initial theme because it runs after the first CSSOM
  paint in CSR and causes a light flash under OS dark mode.
- Do not copy TanStack Start cookie/SSR theme loaders into this static Worker deployment.
- Treat `ScriptOnce` as the preferred vehicle only when the app moves to SSR/Start; reuse the same
  script body from `getThemeBootstrapScript()`.

### Provenance

External guides are behavioral evidence for FOUC prevention. Local theme storage key, `data-theme`
contract, and token values remain repository-owned.

### Local Evidence

- `apps/web/src/lib/theme.ts`
- `apps/web/src/providers/theme-provider.tsx`
- `apps/web/vite.config.ts`
- `packages/design-system/tokens/dark.css`
- `specs/packages/design-system.md`
