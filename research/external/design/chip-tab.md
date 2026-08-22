# Chip Tab 컴포넌트

- Reviewed: 2026-08-22

### Sources

- [SEED ChipTabs 컴포넌트 소스](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/ChipTabs/ChipTabs.tsx)
- [SEED tabs headless 구현](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/tabs/src/useTabs.ts)
- [SEED chip-tabs CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/recipes/chip-tabs.css)
- [SEED 색상 토큰 base.css](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/base.css)
- [SEED ChipTabs 문서](https://seed-design.io/react/components/chip-tabs)

### Adopt

- Root, List, Trigger, Panel로 나눈 compound 구조와 `value`, `defaultValue`, `onValueChange` 계약을 따라요.
- WAI-ARIA Tabs 패턴을 그대로 써요. `role="tablist"`와 `role="tab"`, `aria-selected`, roving tabindex, 화살표 키 이동을 갖춰요. 저장소에서는 Base UI Tabs가 이 동작을 제공해서 headless 구현을 다시 쓰지 않아요.
- 상태별 배경을 하나의 계산식이 아니라 두 쌍의 의미 토큰으로 표현해요. 선택하지 않은 칩은 `background-neutral-weak`와 `background-neutral-weak-hover`, 선택한 칩은 `background-neutral-inverted`와 `background-neutral-inverted-pressed`를 써요. 이 토큰들이 테마별로 뒤집혀서 다크 모드에서 hover 배경이 어긋나지 않아요.
- hover 스타일은 `@media (hover: hover)` 안에서만 적용해서 터치 기기에 hover 상태가 남지 않게 해요.
- pill 반경, medium 36px와 large 40px 최소 높이, 각각 14px와 16px 가로 여백, 칩 사이 8px 간격, medium 굵기를 따라요.
- 비활성은 별도 배경 토큰 없이 커서와 불투명도로만 표현해요.

### Do Not Adopt

- carousel과 embla 기반 스와이프 컨테이너는 가져오지 않아요. 저장소에는 스와이프로 넘기는 탭이 없어요.
- `neutralOutline` variant와 알림 배지 옵션은 지금 쓰는 화면이 없어서 만들지 않아요.
- vanilla-extract recipe와 CSS layer 빌드, 자체 headless tabs 런타임은 가져오지 않아요. Base UI Tabs와 Tailwind 토큰 유틸리티로 대신해요.
- 원본의 fluid font size clamp와 자체 dimension 스케일은 저장소 토큰으로 대체해요.

### Provenance

- daangn/seed-design은 Apache License 2.0이에요. 검토한 revision은 `412b34e21257e33834fa97197f6b375883987dfc`예요.
- 소스와 CSS를 복사하지 않고 API 형태, 접근성 계약, 상태별 토큰 구성만 참고해서 저장소 토큰으로 다시 구현했어요.

### Local Evidence

- `packages/design-system/src/components/chip-tab/chip-tab.tsx`
- `packages/design-system/src/components/chip-tab/chip-tab.test.tsx`
- `packages/design-system/tokens/semantic.css`
- `packages/design-system/tokens/dark.css`
