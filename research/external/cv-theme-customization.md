# 이력서 테마 선택과 출력 표현

- Reviewed: 2026-10-05

### Sources

- [Mobbin 공개 색상 탐색](https://mobbin.com/colors)
- [Reactive Resume 디자인 기준](https://github.com/reactive-resume/reactive-resume/blob/main/DESIGN.md)
- [Reactive Resume 라이선스](https://github.com/reactive-resume/reactive-resume/blob/main/LICENSE)
- [Google Docs 페이지 설정](https://support.google.com/docs/answer/10296604?co=GENIE.Platform%3DDesktop&hl=en)
- [Google Docs 인쇄와 PDF 출력](https://support.google.com/docs/answer/143346?hl=en)
- [W3C WCAG 2.2 텍스트 대비 기준](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### Adopt

- Mobbin의 공개 색상 탐색은 색 이름과 HEX 값을 함께 제공해요. 이 원칙을 바탕으로 프리셋 이름을 유지하고 직접 HEX 입력과 색상 선택기를 함께 제공해요.
- Reactive Resume는 이력서 미리보기를 편집 화면의 중심에 두고 앱과 문서의 색상을 구분해요. 이력서 테마는 공용 앱 테마와 독립적으로 적용하고, 텍스트·구분선·태그가 있는 문서 미리보기와 작은 프리셋 미리보기로 선택 결과를 보여줘요.
- 밝은 배경과 어두운 배경 모두 문서 위계를 확인할 수 있도록 프리셋을 구성해요. 프리셋의 구체적인 색상과 개수는 외부 제품을 복제하지 않고 로컬 문서 표현에 맞춰 정해요.
- Google Docs는 페이지 설정과 인쇄 미리보기에서 출력 결과를 구분해요. 이를 참고해 공개 이력서 배경과 PDF 종이 색상의 적용 범위를 설명하고, PDF 미리보기는 출력에 포함되는 문서 요소만 보여줘요.
- W3C의 일반 텍스트 대비 기준인 4.5:1을 본문과 보조 텍스트에 적용해요. 사용자 배경색의 상대 휘도와 실제 대비를 계산해 텍스트 색상을 보정하므로 중간 밝기나 선명한 배경색에서도 읽기 쉬운 표현을 유지해요.

### Do Not Adopt

- Mobbin의 개별 앱 테마 화면은 공개 탐색에서 내용을 확인하지 못했으므로 특정 제품의 설정 흐름을 직접 검증한 근거로 사용하지 않아요.
- Reactive Resume의 다중 패널 편집기, 글꼴 선택, 템플릿 브랜드와 자유로운 CSS 입력은 도입하지 않아요. 미리보기와 문서 색상 분리 원칙만 채택해요.
- PDF의 원, 점과 모서리 도형 장식은 사용하지 않아요. 사용자의 제거 요청과 `DESIGN.md`의 문서 중심 원칙을 따르는 로컬 결정이며 외부 사례의 공통 규칙으로 일반화하지 않아요.
- 대비 기준을 만족하지 않는 흐린 보조 텍스트를 외부 화면의 시각적 위계를 재현하기 위해 사용하지 않아요.

### Provenance

- Mobbin은 검토일의 공개 Colors 페이지만 참고해요. 로그인 뒤 화면, 유료 자료, 브랜드 색상과 스크린샷을 복사하지 않아요.
- Reactive Resume는 검토 시점의 `main` 브랜치 `DESIGN.md`와 MIT 라이선스를 확인했어요. 원리만 참고하며 코드, 토큰, 템플릿과 자산은 복사하지 않아요.
- Google Docs 도움말은 검토일에 공개된 웹 문서를 기준으로 해요. 제품 동작의 설명만 참고하며 UI 문구와 자산은 복사하지 않아요.
- 대비는 W3C WCAG 2.2의 SC 1.4.3 해설과 상대 휘도 정의를 참고해 독립적으로 계산해요. 테마 색상 대비 검증을 제품 전체의 접근성 적합성 인증으로 확대하지 않아요.

### Local Evidence

- `DESIGN.md`
- `apps/web/src/routes/dashboard/-components/theme-settings.tsx`
- `apps/web/src/components/cv-theme-preview.tsx`
- `apps/web/src/routes/dashboard/-components/pdf-export-options-modal.tsx`
- `apps/web/src/lib/cv-appearance.ts`
- `apps/web/src/lib/cv-appearance.test.ts`
- `apps/web/src/lib/export-cv-pdf.tsx`
- `apps/web/src/lib/export-cv-pdf.test.tsx`
- `packages/cv-document/src/index.ts`
