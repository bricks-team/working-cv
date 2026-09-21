# 로그인 동의 문구 배치

- Reviewed: 2026-09-21

### Sources

- [IBM Carbon Checkbox](https://carbondesignsystem.com/components/checkbox/usage/)
- [GOV.UK Checkboxes](https://design-system.service.gov.uk/components/checkboxes/)

### Adopt

- Carbon의 긴 label 처리 원칙을 따라 여러 줄 문구와 체크박스를 위쪽에 정렬해요. 문구 전체의 중앙에 체크박스를 두지 않아요.
- GOV.UK처럼 label도 클릭할 수 있게 유지하고 동의 여부를 기본 선택하지 않아요.
- 동의 문구와 다음 동작 사이에 간격을 두어 그룹을 구분해요.

### Do Not Adopt

- 외부 제품의 글꼴, 색상, 체크박스 크기는 가져오지 않아요. 로컬 디자인 토큰을 사용해요.
- 명시적 동의를 로그인 버튼 클릭으로 대체하거나 약관 내용을 생략하지 않아요.

### Provenance

- 검토일의 공식 문서를 동작과 배치의 근거로만 사용해요. 외부 코드와 이미지를 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/login/-components/auth-forms.tsx`
- `apps/web/src/routes/login/-components/auth-forms.test.tsx`
