# 테스트 전략

- Reviewed: 2026-08-10

### Sources

- [Vercel: How to scale a large codebase](https://vercel.com/blog/how-to-scale-a-large-codebase)
- [Vercel: Run end-to-end tests after a Preview Deployment](https://vercel.com/kb/guide/how-can-i-run-end-to-end-tests-after-my-vercel-preview-deployment)
- [Linear: Zero Bugs Policy](https://linear.app/now/zero-bugs-policy)
- [Linear: Quality Wednesdays](https://linear.app/now/quality-wednesdays)
- [Toss: 테스트 코드 한 줄을 작성하기까지의 고민](https://toss.tech/article/firesidechat_frontend_3)
- [Toss: 테스트 전략](https://toss.tech/article/test-strategy-server)
- [Playwright: Fast and reliable end-to-end testing](https://playwright.dev/)

### Adopt

- 생성 작업을 게이트 안에서 한 번만 실행하고 독립적인 정적, 단위, D1 통합, 브라우저 작업을 병렬화해요.
- PR에는 핵심 흐름의 작은 브라우저 스모크를 두고 전체 브라우저 회귀는 정기 실행과 고위험 변경에서 사용해요.
- 사용자 위험과 피드백 가치가 낮은 구현 세부 테스트는 제거하고, 실패가 행동을 설명하는 테스트를 유지해요.
- 발견된 결함을 장기 backlog로 쌓기보다 수정, 명시적 비수정 또는 제품 계약 변경 중 하나로 빠르게 결정해요.

### Do Not Adopt

- 조직 규모에 맞춘 전사 의식이나 특정 SaaS의 배포 환경을 그대로 복제하지 않아요.
- 커버리지 숫자와 테스트 개수를 품질 목표로 사용하지 않아요.
- 모든 PR에서 전체 브라우저 회귀를 푸시 훅으로 강제하지 않아요.

### Provenance

- 공개된 회사 기술 글과 Playwright 공식 문서의 원칙만 채택해요. 회사 내부 도구, 수치와 코드는 복제하지 않아요.

### Local Evidence

- `docs/QUALITY.md`
- `package.json`
- `apps/web/playwright.config.ts`
- `.github/workflows/ci.yml`
- `.github/workflows/browser-tests.yml`
