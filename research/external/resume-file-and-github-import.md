# 이력서 파일 및 GitHub 프로젝트 가져오기

- Reviewed: 2026-08-15

### Sources

- [PDF.js 브라우저 예제](https://mozilla.github.io/pdf.js/examples/)
- [fflate 공식 저장소](https://github.com/101arrowz/fflate)
- [GitHub 사용자 공개 저장소 조회 API](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user)
- [GitHub REST API 요청 한도](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

### Adopt

- PDF와 DOCX 원본은 브라우저에서만 읽고 서버에 전송하거나 저장하지 않아요.
- 문서 텍스트에서 인식한 소개, 경력, 학력, 자격 및 수료, 프로젝트를 검토 화면에서 선택한 뒤 저장해요.
- 문서 구조가 다양하므로 인식 결과를 확정 데이터로 간주하지 않아요. 필수 정보나 날짜를 안정적으로 인식하지 못한 항목은 제외하고 이용자에게 알려요.
- GitHub의 사용자 공개 저장소 조회 API를 인증 없이 호출해요. 로그인 연결, 접근 토큰, 비공개 저장소 권한은 요청하지 않아요.
- 포크가 아닌 공개 저장소만 기본 목록에 표시하고, 이용자가 선택한 저장소의 이름, 설명, URL, 언어, 주제만 프로젝트 데이터로 저장해요.
- 인증하지 않은 GitHub API 요청은 IP 기준 요청 한도가 있으므로 한도 응답을 구분해 안내하고 자동 재시도하지 않아요.

### Do Not Adopt

- LinkedIn 페이지 스크래핑, 브라우저 확장 프로그램, 데이터 아카이브 가져오기를 제공하지 않아요.
- PDF와 DOCX의 시각 레이아웃, 이미지, 표를 그대로 복제하지 않아요.
- GitHub의 비공개 저장소, 조직 멤버십 또는 계정 이메일을 조회하지 않아요.

### Provenance

- PDF.js 공식 예제는 브라우저에서 PDF를 읽는 라이브러리 사용 방식을 확인하는 근거로만 사용해요.
- fflate는 DOCX 압축에서 문서 XML만 제한적으로 읽는 구현 도구로 사용하며, Office 문서의 시각 레이아웃을 복제하는 용도로 사용하지 않아요.
- GitHub 공식 API 문서는 공개 저장소 조회가 인증 없이 가능하다는 점과 IP 기준 요청 한도를 확인하는 근거로 사용해요.
- 외부 문서와 구현을 복사하지 않고 공개 API 계약 및 오픈소스 패키지의 배포 코드를 사용해요.

### Local Evidence

- `apps/web/src/lib/profile-import.ts`
- `apps/web/src/lib/github-repositories.ts`
- `apps/web/src/routes/dashboard/-components/resume-file-import.tsx`
- `apps/web/src/routes/dashboard/-components/github-project-import.tsx`
