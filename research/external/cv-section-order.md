# 이력서 섹션 순서

- Reviewed: 2026-08-22

### Sources

- [JSON Resume schema](https://jsonresume.org/schema)
- [JSON Resume 공식 테마 `jsonresume-theme-even`](https://github.com/rbardini/jsonresume-theme-even)
- [Europass CV](https://europa.eu/europass/en/create-europass-cv)

### Adopt

- 공개 이력서와 PDF는 프로필, 경력, 학력, 프로젝트, 자격증 순서로 렌더링해요.
- 대시보드 사이드바 순서와 렌더링 순서를 같게 유지해서 편집 위치와 결과 위치가 어긋나지 않게 해요.

### Do Not Adopt

- JSON Resume나 Europass의 필드 이름, 마크업, 스타일을 복제하지 않아요. 순서 결정만 참고해요.
- 채용 담당자가 이력서를 몇 초 동안 본다는 상업 자료의 수치는 근거로 쓰지 않아요. 해당 자료는 섹션 순서를 다루지 않아요.

### Provenance

- JSON Resume 스키마는 `basics`, `work`, `education`, `skills`, `projects` 순으로 정의하고 공식 테마 소스도 같은 순서로 출력해요. 이 저장소는 스킬 섹션이 없고 경력 다음에 학력, 프로젝트, 자격증을 배치해요.
- Europass는 개인 정보, 경력, 학력, 개인 역량, 추가 정보 순서를 제시하며 프로젝트는 추가 정보에 해당해요.

### Local Evidence

- `apps/web/src/components/cv-view.tsx`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-shell-config.ts`
- `apps/web/src/routes/dashboard/route.tsx`
