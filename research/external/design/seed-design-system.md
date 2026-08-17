# SEED 디자인 시스템

- Reviewed: 2026-08-17

### Sources

- [SEED Design `ee090a3`](https://github.com/daangn/seed-design/tree/ee090a39c3df7fe5ae37f695871a66d5e4085151)
- [SEED Badge 문서](https://seed-design.io/docs/components/badge)
- [SEED Side Navigation source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/SideNavigation/SideNavigation.tsx)
- [SEED Callout source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Callout/Callout.tsx)
- [SEED Snackbar source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Snackbar/Snackbar.tsx)
- [SEED Date Picker headless source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react-headless/date-picker/src/useDatePicker.ts)
- [SEED Date Picker types](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react-headless/date-picker/src/types.ts)
- [SEED Date Picker documentation](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/docs/content/react/components/date-picker.mdx)
- [SEED Help Bubble 문서](https://seed-design.io/docs/components/help-bubble)
- [SEED Help Bubble React 문서](https://seed-design.io/react/components/help-bubble)
- [SEED Loading 가이드](https://seed-design.io/docs/guidelines/loading)
- [SEED Skeleton source](https://github.com/daangn/seed-design/blob/ee090a39c3df7fe5ae37f695871a66d5e4085151/packages/qvism-preset/src/recipes/skeleton.ts)
- [SEED animation keyframes](https://github.com/daangn/seed-design/blob/ee090a39c3df7fe5ae37f695871a66d5e4085151/packages/qvism-preset/src/keyframes.ts)

### Adopt

- 재사용 컴포넌트는 의미 slot과 명시적인 interaction state로 구성해요.
- side navigation은 current, disabled, collapsed, focus와 responsive 상태를 보존해요.
- 지속되는 feedback은 title, description, link, icon과 dismiss anatomy로 나눠요.
- 완료 feedback은 snackbar, 해결할 오류는 workflow 가까이에 두고 pause와 dismiss를 제공해요.
- Badge는 비상호작용 컴포넌트로 유지하고 size, semantic tone과 emphasis를 분리해요.
- Date Picker는 선택한 값과 현재 보이는 날짜 범위를 별도 상태로 관리해요. 처음 열 때는 선택 값, 명시한 기본 보기 날짜, 오늘 순서로 보이는 날짜를 정해요.
- 짧은 입력 도움말은 필드 제목 옆 트리거에서 hover, focus와 tap으로 열고 바깥 영역을 누르면 닫히는 Help Bubble로 제공해요.
- Skeleton은 콘텐츠 구조와 shimmer를 표현하고, 콘텐츠 준비 시 별도의 fade-out과 fade-in을 겹쳐 갑작스러운 교체를 줄여요.
- 진입과 퇴장에는 각각의 easing을 사용하고, 모션 축소 설정에서는 전환 없이 즉시 준비된 콘텐츠를 보여요.

### Do Not Adopt

- SEED source, recipe, token 이름, icon, branding, package API와 runtime dependency를 복사하지 않아요.
- 로컬 control scale과 workflow에 근거가 없는 abstraction을 추가하지 않아요.
- 외부 구현을 `DESIGN.md`, 로컬 접근성 테스트와 source보다 우선하지 않아요.
- wheel picker와 calendar headless 구현 전체를 가져오거나 로컬 picker runtime을 교체하지 않아요.

### Provenance

- 검토한 SEED revision은 Apache-2.0이에요. 동작 근거만 사용하고 API, token, icon과 asset은 저장소가 독립적으로 소유해요.

### Local Evidence

- `DESIGN.md`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `packages/design-system/src/components/callout/callout.tsx`
- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/badge/badge.tsx`
- `packages/design-system/src/components/date-picker/date-picker.tsx`
- `packages/design-system/src/components/date-picker/range-picker.tsx`
- `packages/design-system/src/components/help-bubble/help-bubble.tsx`
- `apps/web/src/routes/dashboard/-components/month-range-fields.tsx`
- `apps/web/src/routes/dashboard/-components/markdown-field-header.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-root.tsx`
- `apps/web/src/routes/dashboard/-components/dashboard-root.module.css`
- `apps/web/src/routes/dashboard/-components/dashboard-editor.module.css`
