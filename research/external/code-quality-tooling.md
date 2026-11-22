# Code quality tooling

- Reviewed: 2026-10-28

## Sources

- [github-slugger](https://github.com/Flet/github-slugger/tree/v2.0.0)
- [Inlang message format](https://inlang.com/m/reootnfj/plugin-inlang-messageFormat/changelog)

- [Oxlint JavaScript plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html)
- [Writing Oxlint plugins](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html)
- [Tailwind theme variables](https://tailwindcss.com/docs/theme)
- [W3C visible focus guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- [Playwright locator keyboard behavior](https://playwright.dev/docs/api/class-locator#locator-press)

- [Undici denial-of-service advisory](https://github.com/nodejs/undici/security/advisories/GHSA-xjj6-f33q-929c)
- [Fast URI scheme advisory](https://github.com/fastify/fast-uri/security/advisories/GHSA-w74x-v6f9-j3xg)

- [github.com GHSA qx66 fv34 fjm8](https://github.com/TanStack/router/security/advisories/GHSA-qx66-fv34-fjm8)
- [Yarn workspace execution](https://yarnpkg.com/cli/workspaces/foreach)
- [github.com GHSA ch52 4w7c c8xp](https://github.com/advisories/GHSA-ch52-4w7c-c8xp)
- [HTTP cache reuse upstream issue](https://github.com/kornelski/http-cache-semantics/issues/56)
- [Yarn dependency audit](https://yarnpkg.com/cli/npm/audit)
- [Yarn workspace dependency upgrades](https://yarnpkg.com/cli/up)
- [Yarn release age gate](https://yarnpkg.com/configuration/yarnrc#npmMinimalAgeGate)
- [Oxlint 1.89 release](https://github.com/oxc-project/oxc/releases/tag/oxlint_v1.89.0)
- [Oxfmt 0.74 release](https://github.com/oxc-project/oxc/releases/tag/oxfmt_v0.74.0)
- [github.com GHSA xjh9 v7x6 24jw](https://github.com/advisories/GHSA-xjh9-v7x6-24jw)
- [github.com GHSA 82fw gwwq j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9)
- [github.com GHSA 7mx3 vvmw hjmv](https://github.com/ardatan/graphql-tools/security/advisories/GHSA-7mx3-vvmw-hjmv)
- [github.com GHSA jp82 f5mq hwhp](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-jp82-f5mq-hwhp)
- [github.com v1.2.2](https://github.com/7rulnik/source-map-js/releases/tag/v1.2.2)
- [github.com GHSA 5gmw xhrv c9v3](https://github.com/tinylibs/tinypool/security/advisories/GHSA-5gmw-xhrv-c9v3)
- [github.com GHSA 85c8 ppgw ccpr](https://github.com/tinylibs/tinypool/security/advisories/GHSA-85c8-ppgw-ccpr)
- [oxc.rs refs.html](https://oxc.rs/docs/guide/usage/linter/rules/react/refs.html)
- [react.dev eslint plugin react hooks](https://react.dev/reference/eslint-plugin-react-hooks)
- [Oxlint configuration](https://oxc.rs/docs/guide/usage/linter/config.html)
- [Oxlint type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- [commitlint rules](https://commitlint.js.org/reference/rules.html)
- [Husky get started](https://typicode.github.io/husky/get-started.html)
- [Husky CI configuration](https://typicode.github.io/husky/how-to.html#ci-server-and-docker)

## Adopt

- Use github-slugger for GitHub heading anchors. Pass the rendered heading text and reuse the slugger within each document.
- Use the configured Inlang plugin version to parse message catalogs. Compare inputs and markup names across locales.

- Use Oxlint's ESLint-compatible plugin API for repository-specific design checks. Exercise the installed CLI in regression tests because this API remains alpha.
- Read semantic names from the token owners. Detect undefined utilities before Tailwind silently omits them.
- Separate static authoring checks from browser evidence for focus, reduced motion, and narrow-screen reflow.
- Assert keyboard focus after Tab before sending Enter through the page keyboard. Locator activation can focus the target itself.

- Resolve fast-uri to 3.1.9 within AJV's compatible range.
- Miniflare still pins undici 7.29.1. Override only that descriptor with patched 7.30.1 until upstream removes the vulnerable pin.
- Keep Wrangler, the Cloudflare Vite plugin, and Worker types compatible. Verify local D1, browser behavior, builds, and audit results.
- Keep Yarn's release age gate. Review explicit upgrade ranges and refresh transitive resolutions only within their owning dependency contracts.

- Use patched TanStack server-function boundaries. Verify `react-start` 1.168.60 and `start-server-core` 1.169.39 or later in the lockfile.
- Run audits, production builds, and browser checks. Follow `docs/QUALITY.md` for complete dependency auditing.
- Keep multipart parsing disabled and update the affected dependencies. Test both the request boundary and package patch.
- Use a narrow Yarn resolution only when upstream pins a vulnerable range or fixes require a different major.
- Restrict the esbuild override to Drizzle Kit's old range. Run type, unit, and D1 integration checks. When Drizzle Kit fixes the range, remove the override.
- Use Yarn workspace execution. Do not add a task runner with an unpatched vulnerable cache dependency.
- React Compiler is not enabled. Disable Compiler-specific refs, purity, effect-state, static-component, and manual-memoization diagnostics.
- Retain hook dependency and call-order checks. Enable type-aware Oxlint and install `oxlint-tsgolint` explicitly.
- Reject unused lint-disable directives. Limit commit scopes to repository workspaces.
- Keep Husky as the local hook runner and disable it during CI installation.

## Do Not Adopt

- Do not use private Tailwind compiler APIs to guess every valid utility. Limit rules to owned semantic namespaces and observed failure patterns.
- Do not turn subjective hierarchy decisions into universal lint errors or replace tokens without checking their intended role.

- Do not classify test-runner promises as unhandled application promises.
- Do not ban or automatically rewrite all type assertions at library boundaries.
- Do not add orchestration dependencies for staged-file checks.

## Provenance

- github-slugger 2.0.0 uses the ISC license. Use the package as a development dependency.
- Keep the lint dependency on Inlang message format at the version in the web project settings.

- Use official configuration contracts only. Do not copy example implementations.

## Local Evidence

- `scripts/oxlint-design-plugin.mjs`
- `scripts/oxlint-design-plugin.test.mjs`
- `apps/web/e2e/page-design.spec.ts`

- `apps/web/package.json`
- `package.json`
- `yarn.lock`
- `apps/server/src/graphql/handler.test.ts`
- `apps/web/e2e/security-boundaries.spec.ts`
- `.oxlintrc.json`
- `commitlint.config.ts`
- `scripts/check-staged-files.mjs`
- `.github/workflows/ci.yml`
- `apps/web/src/lib/browser-api/client.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
