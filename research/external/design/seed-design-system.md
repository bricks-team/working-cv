# SEED 디자인 시스템

- Reviewed: 2026-08-08

### Sources

- [SEED Design `b1c26fe`](https://github.com/daangn/seed-design/tree/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8)
- [SEED Badge 문서](https://seed-design.io/docs/components/badge)
- [SEED Side Navigation source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/SideNavigation/SideNavigation.tsx)
- [SEED Callout source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Callout/Callout.tsx)
- [SEED Snackbar source](https://github.com/daangn/seed-design/blob/b1c26fe31295a5b51ec58f6126d91cf7dc1337d8/packages/react/src/components/Snackbar/Snackbar.tsx)

### Adopt

- 재사용 컴포넌트는 의미 slot과 명시적인 interaction state로 구성해요.
- side navigation은 current, disabled, collapsed, focus와 responsive 상태를 보존해요.
- 지속되는 feedback은 title, description, link, icon과 dismiss anatomy로 나눠요.
- 완료 feedback은 snackbar, 해결할 오류는 workflow 가까이에 두고 pause와 dismiss를 제공해요.
- Badge는 비상호작용 컴포넌트로 유지하고 size, semantic tone과 emphasis를 분리해요.

### Do Not Adopt

- SEED source, recipe, token 이름, icon, branding, package API와 runtime dependency를 복사하지 않아요.
- 로컬 control scale과 workflow에 근거가 없는 abstraction을 추가하지 않아요.
- 외부 구현을 `DESIGN.md`, 로컬 접근성 테스트와 source보다 우선하지 않아요.

### Provenance

- 검토한 SEED revision은 Apache-2.0이에요. 동작 근거만 사용하고 API, token, icon과 asset은 저장소가 독립적으로 소유해요.

### Local Evidence

- `DESIGN.md`
- `packages/design-system/src/components/side-navigation/side-navigation.tsx`
- `packages/design-system/src/components/callout/callout.tsx`
- `packages/design-system/src/components/snackbar/snackbar.tsx`
- `packages/design-system/src/components/badge/badge.tsx`
