# 학교 디렉터리

- Reviewed: 2026-08-13

### Sources

- [대학알리미 공시대상대학](https://m.academyinfo.go.kr/intro/intro0330/intro.do)
- [대학알리미 통합검색](https://m.academyinfo.go.kr/search/search.do)
- [대한민국 정부 Study in Korea 대학 검색](https://www.studyinkorea.go.kr/en/search_v1.do)
- [서울대학교 공식 홈페이지](https://www.snu.ac.kr/)

### Adopt

- 학교 이름과 웹사이트는 대학알리미 또는 대한민국 정부의 대학 검색으로 학교 존재를 확인하고 각 학교 공식 홈페이지에서 현재 표기를 확인해요.
- 사용자가 디렉터리 학교를 선택한 학력만 학교 ID에 연결하고 자유 입력 학력은 이름만 보존해요.
- 연결된 학력도 사용자가 선택한 학교 이름 스냅샷을 함께 암호화 문서에 저장해 학교명 변경이 기존 CV를 자동으로 바꾸지 않게 해요.
- 학교 상태, 유형, 출처와 이름 종류는 제한된 값만 허용하고 필수 출처 필드는 `NOT NULL`과 `CHECK` 제약으로 관리해요.

### Do Not Adopt

- 학교 디렉터리 선택을 졸업이나 재학 사실의 검증으로 표시하지 않아요.
- 학교 로고, 교표, 캐릭터 또는 학교가 제공하는 사진을 복제하거나 표시하지 않아요.
- 대학알리미나 Study in Korea의 페이지, 설명, 순위 또는 통계를 복제하지 않아요.
- 비공개 CV의 학교 ID를 암호화 문서 밖에 별도로 저장하거나 재학 통계에 사용하지 않아요.

### Provenance

- 학교 이름, 국가 코드와 공식 도메인처럼 공개된 사실만 수동으로 큐레이션해요.
- 대학알리미는 고등교육법 등에 따른 공시대상 대학을 안내하고, Study in Korea는 최신 정보는 학교 공식 홈페이지에서 확인하도록 명시해요. 따라서 각 행의 `source_reference`에는 해당 학교 공식 홈페이지를 저장해요.
- 외부 페이지의 문구, 데이터베이스 전체, HTML과 시각 자산은 복사하지 않아요.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/drizzle/0010_old_zodiak.sql`
- `apps/server/src/graphql/data.ts`
- `apps/web/src/hooks/use-school-search.ts`
- `apps/web/src/routes/dashboard/-components/school-combobox.tsx`
