# 떠 있는 표면의 모션

- Reviewed: 2026-08-09

### Sources

- [Base UI animation handbook](https://base-ui.com/react/handbook/animation)
- [Jakub Krehel skills](https://github.com/jakubkrehel/skills)
- [Emil Kowalski skills](https://github.com/emilkowalski/skills)

### Adopt

- 메뉴, 셀렉트, 콤보박스, 팝오버와 툴팁은 같은 transform과 opacity transition을 사용해요.
- 앵커가 있는 표면은 Base UI의 `--transform-origin`을 사용해 트리거와 공간적으로 연결해요.
- 시작과 종료 scale은 `0.98`로 제한하고 종료도 opacity와 scale이 완료된 뒤 unmount되게 해요.
- 버튼의 짧은 press scale, 스낵바의 transform 기반 스택과 reduced motion 처리는 유지해요.

### Do Not Adopt

- 반복되는 navigation 전환, list hover와 입력에 stagger, blur 또는 spring을 추가하지 않아요.
- 라이브러리 예제의 duration, easing, radius와 shadow를 제품 token보다 우선하지 않아요.
- 모든 컴포넌트에 `will-change`를 미리 추가하지 않아요.

### Provenance

- 공개 저장소의 인터랙션 원칙만 검토하고 코드, 문구와 asset은 복제하지 않아요.
- Base UI의 공개 CSS 변수 계약을 사용하며 제품의 class와 token은 저장소가 소유해요.

### Local Evidence

- `packages/design-system/src/recipes/floating-surface.ts`
- `packages/design-system/src/components/dialog/dialog.tsx`
- `packages/design-system/src/components/combobox/combobox.tsx`
- `packages/design-system/src/components/menu/menu.tsx`
- `packages/design-system/src/components/popover/popover.tsx`
- `packages/design-system/src/components/select/select.tsx`
- `packages/design-system/src/components/tooltip/tooltip.tsx`
- `packages/design-system/src/components/snackbar/snackbar.module.css`
