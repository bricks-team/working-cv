# 클라이언트 PDF 내보내기

- Reviewed: 2026-10-18

### Sources

- [React-pdf 이미지 레이아웃](https://github.com/diegomura/react-pdf/blob/master/packages/layout/src/image/fetchImage.ts)
- [React-pdf 고급 사용법](https://react-pdf.org/advanced)
- [Fontsource V5 마이그레이션](https://fontsource.org/docs/getting-started/migrate-v5)
- [React-pdf 글꼴 등록](https://react-pdf.org/fonts)
- [Pretendard 저장소](https://github.com/orioncactus/pretendard)
- [W3C Web Share API](https://www.w3.org/TR/web-share/)

### Adopt

- 브라우저 인쇄 대화상자 대신 클라이언트에서 PDF Blob을 생성해 내보내요.
- PDF 엔진과 글꼴은 내보내기 의도가 생긴 뒤에만 불러와 초기 화면 번들에서 제외해요.
- 일본어와 중국어 PDF에는 Fontsource V5의 japanese, chinese-simplified, chinese-traditional WOFF 파일을 번들에 포함해 등록하고, 전체 Pretendard를 fallback으로 지정해 확장 라틴 문자와 한국어도 같은 문서에 출력해요.
- A4 문서에 Pretendard를 등록해 한국어와 영어를 같은 문서에서 선택 가능한 텍스트로 출력해요.
- iOS와 iPadOS에서 파일 공유를 지원하면 같은 PDF Blob을 `File`로 감싸 운영체제의 저장·공유 시트에 전달해요.
- Android Chrome은 네이티브 공유 지원 판정과 무관하게 Blob URL 다운로드를 사용해 기기의 다운로드 폴더에 저장해요.
- 파일 공유를 지원하지 않는 환경에서는 Blob URL 다운로드 링크를 문서에 연결해 실행하고, 다운로드가 시작될 시간을 확보한 뒤 URL을 해제해요.
- PDF 레이아웃의 바이너리 이미지 판별은 `ArrayBuffer.isView()`를 사용하도록 Yarn 패치를 적용해요. Node Buffer도 TypedArray이므로 브라우저 전역 Buffer 없이 같은 분기를 유지해요.
- 공개 R2 프로필 이미지는 자격 증명 없이 가져와 데이터 URL로 변환한 뒤 PDF에 포함해요.
- OAuth 제공자 아바타는 서버가 R2로 수집한 뒤에만 PDF에 포함하고, 아직 외부 URL이거나 수집에 실패하면 이미지 없이 PDF를 계속 만들어요.

### Do Not Adopt

- 렌더러가 제공하는 다운로드 UI는 사용하지 않고 기존 디자인 시스템 버튼과 로딩 상태를 유지해요.
- 외부 글꼴 URL에 런타임으로 의존하지 않아요.
- 화면 DOM을 이미지로 캡처하는 방식은 텍스트 선택과 선명도를 잃으므로 사용하지 않아요.
- 파일 공유 지원 여부를 추측하지 않고 `navigator.canShare()` 결과를 확인해요.

### Provenance

- React-pdf 4.9.0의 MIT 라이선스와 Pretendard 1.3.9·Fontsource Noto Sans 5.3.1의 SIL Open Font License 1.1을 확인했어요. 레이아웃 패치는 설치된 MIT 패키지의 이미지 판별 조건만 수정하며 라이선스를 보존해요. W3C의 파일 공유와 지원 확인 계약만 채택하며, PDF 레이아웃과 기기 분기는 프로젝트 데이터와 브라우저 기능 감지를 기준으로 작성해요.

### Local Evidence

- `.yarn/patches/@react-pdf-layout-npm-5.2.0-4074491509.patch`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/lib/export-cv-pdf.test.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-editor.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
- `apps/web/e2e/pdf-export.spec.ts`
- `apps/server/src/avatar-ingest.ts`
- `research/internal/oauth-avatar-r2-ingest.md`
