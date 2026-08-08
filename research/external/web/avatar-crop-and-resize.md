# 프로필 이미지 크롭과 축소

- Reviewed: 2026-08-09

### Sources

- [react-easy-crop 공식 저장소](https://github.com/ValentinH/react-easy-crop)
- [pica 공식 저장소](https://github.com/nodeca/pica)

### Adopt

- 1:1 크롭 영역에서 포인터, 터치, 키보드로 이미지 위치와 확대 비율을 조정해요.
- 원본 이미지는 브라우저에서 512×512 이하로 축소하고 WebP로 인코딩한 뒤 업로드해요.
- 처리 결과만 기존 2MB 서버 제한을 통과하도록 해 원본 용량과 R2 비용을 분리해요.

### Do Not Adopt

- 회전, 자유 비율, 필터와 같은 프로필 이미지에 필요하지 않은 편집 기능은 제공하지 않아요.
- 라이브러리의 기본 색상이나 제품 스타일은 사용하지 않고 프로젝트 토큰으로 표현해요.
- 원본 이미지를 R2에 별도로 보관하지 않아요.

### Provenance

- react-easy-crop 6.2.3과 pica 10.0.2의 MIT 라이선스 API를 사용해요. 예제 UI와 스타일은 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/dashboard/-components/avatar-crop-dialog.tsx`
- `apps/web/src/routes/dashboard/-components/avatar-image.ts`
- `apps/web/src/routes/dashboard/-components/profile-form.tsx`
- `apps/web/e2e/critical-workflows.spec.ts`
