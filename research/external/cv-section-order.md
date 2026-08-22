# 이력서 섹션 순서

- Reviewed: 2026-08-22

### Sources

- [JSON Resume schema](https://jsonresume.org/schema)
- [JSON Resume 공식 테마 `jsonresume-theme-even`](https://github.com/rbardini/jsonresume-theme-even)
- [Europass CV](https://europa.eu/europass/en/create-europass-cv)

### Adopt

- 공개 이력서와 PDF는 프로필, 스킬, 경력, 학력, 프로젝트, 자격증 순서로 렌더링해요.
- 대시보드 사이드바 순서와 렌더링 순서를 같게 유지해서 편집 위치와 결과 위치가 어긋나지 않게 해요.
- 스킬은 프로필 바로 다음에 둬요. 읽는 사람이 소개를 본 직후 다룰 수 있는 기술을 한눈에 확인하고 그 근거를 경력과 학력에서 찾아요.

### Do Not Adopt

- JSON Resume나 Europass의 필드 이름, 마크업, 스타일을 복제하지 않아요. 순서 결정만 참고해요.
- 스킬을 경력과 학력 뒤에 두는 JSON Resume의 배열 순서는 따르지 않아요. 이 저장소는 역량을 먼저 보여주는 배치를 골랐어요.
- 채용 담당자가 이력서를 몇 초 동안 본다는 상업 자료의 수치는 근거로 쓰지 않아요. 해당 자료는 섹션 순서를 다루지 않아요.
- 링크드인처럼 자격증을 스킬 앞에 두는 배치는 공개된 명세가 없어 따르지 않아요.

### Provenance

- JSON Resume 스키마는 `basics`, `work`, `education`, `skills`, `projects` 순으로 정의하고 공식 테마 소스도 같은 순서로 출력해요. 저장소는 이 가운데 스킬 위치만 바꿨어요.
- Europass는 개인 정보, 경력, 학력, 개인 역량, 추가 정보 순서를 제시하며 프로젝트는 추가 정보에 해당해요.
- 한국 이력서는 자격증을 스킬보다 앞에 두는 관행이 있고 일본 직무경력서는 경력 뒤에 스킬을 두지만, 두 관행 모두 공개된 규격이 아니라 참고만 했어요.

### Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-shell-config.ts`
- `apps/web/src/routes/dashboard/route.tsx`
