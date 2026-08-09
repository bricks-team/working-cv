# 에이전트 탐색 하네스

- Reviewed: 2026-08-10

### Sources

- [OpenAI Harness engineering](https://openai.com/index/harness-engineering/)
- [Andrej Karpathy LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)

### Adopt

- 루트 `AGENTS.md`는 모든 세부 정보를 담는 설명서가 아니라 저장소 지도와 공통 불변 조건을 제공해요.
- 워크스페이스별 `AGENTS.md`는 해당 경로에서만 필요한 구조와 검증 명령을 제공해요.
- 문서는 점진적으로 탐색할 수 있도록 서로 연결하고 구현, 테스트, 설정 파일을 최종 근거로 사용해요.
- 연구 노트는 출처와 로컬 구현 사이의 지속적인 연결만 보존하며, 같은 자료를 반복해서 조사하지 않게 해요.
- 에이전트가 격리된 로컬 앱을 직접 실행하고 DOM, 스크린샷과 실제 상호작용으로 결과를 검증할 수 있게 해요.
- PR 템플릿은 의도, 공개 범위, 검증 증거와 복구 방법을 요구하고 정기 정리로 오래된 테스트와 문서를 제거해요.

### Do Not Adopt

- 저장소 전체를 복제하는 긴 지침, 자동 생성한 코드 색인, 별도 에이전트 orchestration 계층은 만들지 않아요.
- 외부 문구, 코드, 분류 체계와 이름을 복사하지 않아요.
- 완료된 작업 계획과 시점별 상태 보고서를 지식 문서로 보존하지 않아요.

### Provenance

- 두 자료의 원칙만 저장소 구조에 적용해요. 원문, 예제 코드와 브랜드 자산은 복제하지 않아요.
- OpenAI 문서는 2026-08-08 공개 페이지를, Karpathy 자료는 같은 날 공개 gist를 검토했어요.

### Local Evidence

- `AGENTS.md`
- `apps/server/AGENTS.md`
- `apps/web/AGENTS.md`
- `docs/README.md`
- `research/README.md`
- `docs/QUALITY.md`
- `.github/pull_request_template.md`
