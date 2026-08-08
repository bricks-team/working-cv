# Vite CSR theme bootstrap

- Reviewed: 2026-08-04

### Sources

- [TanStack Router ScriptOnce](https://tanstack.com/router/latest/docs/guide/document-head-management)
- [shadcn TanStack Start dark mode](https://ui.shadcn.com/docs/dark-mode/tanstack-start)

### Adopt

- 첫 paint 전에 `localStorage.theme` 또는 `prefers-color-scheme`을 동기적으로 확인하고 `data-theme`과 `colorScheme`을 설정해요.
- Vite `transformIndexHtml`에서 공용 `getThemeBootstrapScript()` 결과를 주입해 `ThemeProvider`와 drift하지 않게 해요.
- design-system CSS가 적용되면 임시 canvas background를 제거해요.

### Do Not Adopt

- CSR 첫 theme 처리를 React `useLayoutEffect`에 맡기지 않아요.
- static Worker에 TanStack Start의 cookie와 SSR loader를 가져오지 않아요.
- SSR을 실제 도입하기 전에는 `ScriptOnce` abstraction을 추가하지 않아요.

### Provenance

- 외부 자료는 FOUC 방지 동작만 판단하는 근거예요. storage key, theme contract와 token은 저장소가 소유해요.

### Local Evidence

- `apps/web/src/lib/theme.ts`
- `apps/web/src/providers/theme-provider.tsx`
- `apps/web/vite.config.ts`
- `packages/design-system/tokens/dark.css`
