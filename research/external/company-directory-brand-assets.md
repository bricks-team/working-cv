# 회사 디렉터리와 브랜드 자산

- Reviewed: 2026-08-13

### Sources

- [LinkedIn 경력의 회사명과 로고 표시](https://www.linkedin.com/help/linkedin/answer/a545605/adding-a-company-name-and-logo-to-a-profile?lang=en)
- [LinkedIn Page 로고 변경 권한](https://www.linkedin.com/help/linkedin/answer/a1399545)
- [LinkedIn Page 검증](https://www.linkedin.com/help/linkedin/answer/a6275638)
- [LinkedIn Organization Lookup API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/organizations/organization-lookup-api?view=li-lms-2026-03)
- [Simple Icons 법적 고지](https://github.com/simple-icons/simple-icons/blob/develop/DISCLAIMER.md)
- [Simple Icons CC0 전문](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md)
- [OpenDART 기업개황 API](https://opendart.fss.or.kr/guide/detail.do?apiGrpCd=DS001&apiId=2019002)

### Adopt

- 사용자가 디렉터리 회사를 선택한 경력만 회사 ID에 연결하고 자유 입력 경력은 이름만 보존해요.
- 승인된 로고 행이 있는 회사만 로고를 표시하고, 로고가 없거나 검토 기한이 지난 회사는 로고 영역을 렌더링하지 않아요.
- 로고 승인에는 원본, 저장소 버전, 개별 라이선스, 브랜드 가이드, 검토일과 다음 검토일을 모두 요구해요.
- 회사 이름과 웹사이트는 공식 사이트를 기준으로 큐레이션하고, OpenDART는 한국 공시대상 기업의 교차 확인 자료로 사용해요.
- 회사와 연결된 경력은 회사 이름 스냅샷도 함께 보존해 사명 변경이 기존 CV를 자동으로 바꾸지 않게 해요.

### Do Not Adopt

- GitHub 저장소의 라이선스를 개별 회사 상표의 포괄적 사용 허가로 해석하지 않아요.
- 외부 SVG CDN이나 회사 홈페이지 자산을 사용자 화면에서 직접 불러오지 않아요.
- 디렉터리에 없는 회사에 로고, 글자 아바타 또는 추정 이미지를 만들지 않아요.
- 회사 ID 선택을 재직 사실의 검증으로 표시하지 않아요.
- 비공개 CV의 회사 ID를 암호화 문서 밖에 별도로 저장하거나 재직 통계에 사용하지 않아요.

### Provenance

- LinkedIn은 회사 Page를 기준 엔터티로 사용하고 Page를 선택한 경력에만 Page 이름과 로고를 표시해요. Page가 없으면 로고를 표시하지 않고 super admin이 로고를 관리해요. 이 결합 방식만 제품 계약에 채택하며 LinkedIn 데이터나 자산은 복제하지 않아요.
- Simple Icons는 후보 SVG의 원본과 가이드라인을 찾는 보조 자료로만 사용해요. 저장소가 CC0여도 개별 아이콘의 상표권을 허가하지 않는다는 프로젝트 고지를 승인 기준에 반영해요.
- 이 노트는 개별 로고 사용에 대한 법률 자문이나 권리자의 허락을 대신하지 않아요.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/graphql/data.ts`
- `apps/web/src/hooks/use-company-search.ts`
- `apps/web/src/routes/dashboard/-components/company-combobox.tsx`
