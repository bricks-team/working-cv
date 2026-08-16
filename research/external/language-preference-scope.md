# 언어 기본값과 페이지 범위 전환

- Reviewed: 2026-08-16

### Sources

- [solved.ac 한국어 개인정보 처리방침](https://solved.ac/ko/privacy)
- [solved.ac 영어 개인정보 처리방침](https://solved.ac/en/privacy)
- [Luma 개인정보 처리방침](https://lu.ma/privacy-policy)

### Adopt

- 계정에 명시한 언어가 없으면 브라우저 언어를 기본값으로 사용해요.
- 로그인 사용자가 설정에서 선택한 언어는 계정에 저장하고 다른 기기에서도 우선 적용해요.
- FAQ와 법적 문서의 언어 선택은 URL 검색 매개변수로 표현해 새로고침, 공유, 뒤로 가기가 가능하게 해요.
- 문서 안에서 고른 언어는 해당 문서에만 적용하고 전역 언어 기본값을 변경하지 않아요.
- 문서 내용과 탐색 UI가 같은 언어로 읽히도록 문서 루트의 `lang` 속성도 함께 변경해요.

### Do Not Adopt

- 외부 사이트의 UI, 문구, 코드 또는 URL 구조를 복사하지 않아요.
- 문서 페이지의 임시 언어 선택을 계정 설정이나 전역 쿠키에 저장하지 않아요.
- 지원하지 않는 언어를 추측하거나 브라우저 언어보다 낮은 우선순위의 임의 기본값을 만들지 않아요.

### Provenance

- 공개 페이지의 관찰 가능한 언어 전환 범위와 URL 동작만 검토했어요. 소스 코드와 브랜드 자산은 복사하지 않았어요.

### Local Evidence

- `apps/web/src/lib/i18n/locale-strategy.ts`
- `apps/web/src/lib/i18n/language-preference.ts`
- `apps/web/src/lib/i18n/document-language.ts`
- `apps/web/src/components/legal-language-selector.tsx`
- `apps/web/src/routes/dashboard/-components/profile-settings-form.tsx`
- `apps/server/src/language-preference.ts`
