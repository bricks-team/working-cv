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
- [Bun workspace execution](https://bun.com/docs/pm/filter)
- [github.com GHSA ch52 4w7c c8xp](https://github.com/advisories/GHSA-ch52-4w7c-c8xp)
- [HTTP cache reuse upstream issue](https://github.com/kornelski/http-cache-semantics/issues/56)
- [Bun dependency audit](https://bun.com/docs/pm/cli/audit)
- [Bun dependency updates](https://bun.com/docs/pm/cli/update)
- [Bun release age gate](https://bun.com/docs/runtime/bunfig#install-minimumreleaseage)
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

Static rules can check token names. They cannot establish keyboard behavior or visual alignment.

## Do Not Adopt

Private compiler APIs, blanket assertion bans and automatic token substitutions cannot establish the intended semantic role.

## Provenance

- github-slugger 2.0.0 uses the ISC license. Use the package as a development dependency.
- Keep the lint dependency on Inlang message format at the version in the web project settings.

- Use official configuration contracts only. Do not copy example implementations.

## Local Evidence

- `scripts/oxlint-design-plugin.mjs`

- `apps/web/package.json`
- `package.json`
- `bun.lock`
- `.oxlintrc.json`
- `commitlint.config.ts`
- `scripts/check-staged-files.mjs`
- `.github/workflows/ci.yml`
- `apps/web/src/lib/browser-api/client.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
