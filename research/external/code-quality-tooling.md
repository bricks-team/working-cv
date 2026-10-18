# 코드 품질 도구

- Reviewed: 2026-10-18

### Sources

- [TanStack Start server-function XSS 보안 권고](https://github.com/TanStack/router/security/advisories/GHSA-qx66-fv34-fjm8)
- [Yarn workspace execution](https://yarnpkg.com/cli/workspaces/foreach)
- [HTTP cache reuse 보안 권고](https://github.com/advisories/GHSA-ch52-4w7c-c8xp)
- [HTTP cache reuse upstream issue](https://github.com/kornelski/http-cache-semantics/issues/56)
- [Yarn dependency audit](https://yarnpkg.com/cli/npm/audit)
- [busboy multipart boundary 보안 권고](https://github.com/advisories/GHSA-xjh9-v7x6-24jw)
- [Vitest mocker 경로 검증 보안 권고](https://github.com/advisories/GHSA-82fw-gwwq-j7x9)
- [GraphQL Tools mergeDeep 보안 권고](https://github.com/ardatan/graphql-tools/security/advisories/GHSA-7mx3-vvmw-hjmv)
- [Seroval TypedArray 역직렬화 보안 권고](https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-jp82-f5mq-hwhp)
- [source-map-js 보안 패치 릴리스](https://github.com/7rulnik/source-map-js/releases/tag/v1.2.2)
- [Tinypool worker 옵션 보안 권고](https://github.com/tinylibs/tinypool/security/advisories/GHSA-5gmw-xhrv-c9v3)
- [Tinypool run 옵션 보안 권고](https://github.com/tinylibs/tinypool/security/advisories/GHSA-85c8-ppgw-ccpr)
- [Oxlint React Compiler 진단](https://oxc.rs/docs/guide/usage/linter/rules/react/refs.html)
- [React Compiler 린트 적용 범위](https://react.dev/reference/eslint-plugin-react-hooks)
- [Oxlint configuration](https://oxc.rs/docs/guide/usage/linter/config.html)
- [Oxlint type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- [commitlint rules](https://commitlint.js.org/reference/rules.html)
- [Husky get started](https://typicode.github.io/husky/get-started.html)
- [Husky CI configuration](https://typicode.github.io/husky/how-to.html#ci-server-and-docker)

### Adopt

- TanStack Start는 server-function 입력과 응답 경계의 XSS 수정 버전을 사용해요. `react-start` 1.168.60과 `start-server-core` 1.169.39 이상을 lockfile에서 확인하고 보안 감사와 프로덕션 빌드·브라우저 검증을 실행해요.
- Yarn 감사는 전체 워크스페이스와 간접 의존성, 개발 도구를 포함하고 CI와 푸시 전 검증에서 실행해요. 사용 중단 안내만 제외하며 알려진 보안 권고는 심각도와 무관하게 실패로 처리해요.
- GraphQL의 multipart 파싱 차단은 유지하고 의존성 자체도 보안 패치 버전으로 갱신해요. 요청 경계 차단과 라이브러리 업데이트를 함께 검증해요.
- 상위 패키지가 취약 버전을 고정하거나 패치가 다른 major에만 있으면 해당 의존성 범위에 한정한 Yarn resolution을 사용해요. Drizzle Kit의 구형 esbuild 범위만 패치 버전으로 재지정하고 타입 검사, 단위 테스트와 D1 통합으로 호환성을 검증해요. 상위 패키지가 수정 버전을 사용하면 별도 resolution을 남기지 않아요.
- 워크스페이스 실행은 Yarn `workspaces foreach`로 통합해요. 루트 재귀 실행을 제외하고 빌드는 개발 의존성까지 위상 순서를 지켜요. 보안 권고에 수정 버전이 없는 캐시 의존성을 포함하는 별도 작업 실행기는 사용하지 않아요.
- React Compiler를 빌드에 적용하지 않으므로 Compiler 기반의 refs, purity, set-state-in-effect, static-components와 수동 메모이제이션 진단은 비활성화해요. 기존 hooks 의존성과 호출 순서 검사는 유지해요.
- Oxlint의 루트 설정에서 타입 인식 규칙을 활성화하고 `oxlint-tsgolint`를 명시적으로 설치해요.
- 사용하지 않는 lint 비활성화 지시문을 로컬과 CI에서 오류로 처리해요.
- 커밋 scope는 저장소의 워크스페이스 계약과 동일하게 제한해요.
- Husky는 가벼운 로컬 Git hook 실행기로 유지하고 CI 설치 단계에서는 비활성화해요.

### Do Not Adopt

- 테스트 러너가 반환하는 Promise를 애플리케이션의 처리되지 않은 Promise와 동일하게 취급하지 않아요.
- 타입 단언을 일괄 금지하거나 자동 수정해서 라이브러리 경계의 안전한 narrowing을 훼손하지 않아요.
- staged 파일 검사에 별도 orchestration 의존성을 추가하지 않아요.

### Provenance

- 공식 문서의 설정 계약만 참고하고 예제 코드는 복사하지 않아요.

### Local Evidence

- `apps/web/package.json`
- `package.json`의 `security:audit`, `verify:local`과 `resolutions`
- `yarn.lock`
- `apps/server/src/graphql/handler.test.ts`
- `apps/web/e2e/security-boundaries.spec.ts`
- `.oxlintrc.json`
- `commitlint.config.ts`
- `scripts/check-staged-files.mjs`
- `.github/workflows/ci.yml`
- `apps/web/src/lib/browser-api/client.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
