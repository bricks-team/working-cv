# 클라이언트 PDF 내보내기

- Reviewed: 2026-08-09

### Sources

- [React-pdf 고급 사용법](https://react-pdf.org/advanced)
- [React-pdf 글꼴 등록](https://react-pdf.org/fonts)
- [Pretendard 저장소](https://github.com/orioncactus/pretendard)

### Adopt

- 브라우저 인쇄 대화상자 대신 클라이언트에서 PDF Blob을 생성해 바로 다운로드해요.
- PDF 엔진과 글꼴은 내보내기 의도가 생긴 뒤에만 불러와 초기 화면 번들에서 제외해요.
- A4 문서에 Pretendard를 등록해 한국어와 영어를 같은 문서에서 선택 가능한 텍스트로 출력해요.
- 원격 바이너리 자산을 PDF 입력에서 제외해 내보내기 중 외부 API를 호출하지 않아요.

### Do Not Adopt

- 렌더러가 제공하는 다운로드 UI는 사용하지 않고 기존 디자인 시스템 버튼과 로딩 상태를 유지해요.
- 외부 글꼴 URL에 런타임으로 의존하지 않아요.
- 저장된 프로필 이미지는 원격 URL만 제공되므로 로컬 PDF에 포함하지 않아요.
- 화면 DOM을 이미지로 캡처하는 방식은 텍스트 선택과 선명도를 잃으므로 사용하지 않아요.

### Provenance

- React-pdf 4.5.1의 MIT 라이선스와 Pretendard 1.3.9의 SIL Open Font License 1.1을 확인했어요. 문서의 API 계약만 참고하고 PDF 레이아웃은 프로젝트 데이터와 디자인 토큰을 기준으로 작성해요.

### Local Evidence

- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/routes/dashboard/-components/encrypted-dashboard-editor.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
