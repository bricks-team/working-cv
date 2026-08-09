# 코드 품질 도구

- Reviewed: 2026-08-09

### Sources

- [Oxlint configuration](https://oxc.rs/docs/guide/usage/linter/config.html)
- [Oxlint type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- [commitlint rules](https://commitlint.js.org/reference/rules.html)
- [Husky get started](https://typicode.github.io/husky/get-started.html)
- [Husky CI configuration](https://typicode.github.io/husky/how-to.html#ci-server-and-docker)

### Adopt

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

- `.oxlintrc.json`
- `commitlint.config.ts`
- `scripts/check-staged-files.mjs`
- `.github/workflows/ci.yml`
- `apps/web/src/lib/browser-api/client.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
