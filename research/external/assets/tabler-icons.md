# Tabler control icon

- Reviewed: 2026-08-08

### Sources

- [Tabler icon catalog](https://tabler.io/icons)
- [`v3.45.0` outline SVG](https://github.com/tabler/tabler-icons/tree/v3.45.0/icons/outline)
- [`v3.45.0` MIT license](https://github.com/tabler/tabler-icons/blob/v3.45.0/LICENSE)

### Adopt

- 검토한 `v3.45.0`의 작은 SVG path geometry를 공용 control icon에 사용해요.
- 학력에는 `school`, 자격·수료에는 `certificate` outline geometry를 사용해 의미를 구분해요.
- 모든 path는 저장소의 `Icon` wrapper로 렌더링해 크기와 접근성 계약을 유지해요.
- 복사한 path data의 출처는 고정된 version URL로 보존해요.

### Do Not Adopt

- Tabler runtime package, generated style, wrapper, branding과 brand logo를 가져오지 않아요.
- 고정되지 않은 catalog revision에서 geometry를 자동 갱신하지 않아요.

### Provenance

- Tabler Icons `v3.45.0`은 MIT license예요. 작은 SVG path data만 사용하고 component 구조와 wrapper는 저장소가 소유해요.

### Local Evidence

- `packages/icon/src/__tests__/icons.test.tsx`
- `packages/icon/src/components/check-icon.tsx`
- `packages/icon/src/components/close-icon.tsx`
- `packages/icon/src/components/chevron-down-icon.tsx`
- `packages/icon/src/components/school-icon.tsx`
- `packages/icon/src/components/certificate-icon.tsx`
