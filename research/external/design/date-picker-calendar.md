# 달력 셀 시각 규칙과 직접 구현

- Reviewed: 2026-08-22

### Sources

- [SEED DatePicker 문서](https://seed-design.io/react/components/date-picker)
- [SEED DatePicker 디자인 가이드](https://seed-design.io/components/date-picker)
- [SEED DatePicker 컴포넌트 소스](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/DatePicker/DatePicker.tsx)
- [SEED date-picker CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/recipes/date-picker.css)
- [SEED date-picker headless 구현](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/useDatePicker.ts)
- [SEED 달력 날짜 계산 유틸](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/date.ts)
- [SEED wheel picker 컬럼 구현](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/wheel-picker/src/useWheelPickerColumn.tsx)

### Adopt

- 날짜 칸의 배경은 사각형이 아니라 원이에요. 셀은 격자 한 칸을 가득 채우고 그 안에 지름이 고정된 원을 겹쳐 그려요.
- 선택한 날짜는 브랜드 색이 아니라 반전 중립 색을 써요. 배경은 `background-neutral-inverted`, 글자는 `foreground-neutral-inverted`예요. hover는 `background-neutral-inverted-pressed`로 한 단계만 바꿔요.
- 오늘 날짜는 `background-neutral-weak` 원으로 표시하고 글자색은 그대로 둬요.
- 기간 선택의 띠는 셀 래퍼의 가상 요소로 그려요. 중간 날짜는 셀 좌우 끝까지 채우고, 시작 날짜는 가로 중앙에서 오른쪽 끝까지, 끝 날짜는 왼쪽 끝에서 가로 중앙까지만 채워요. 띠는 시작과 끝이 모두 정해졌을 때만 그려요.
- 시작과 끝이 같은 하루짜리 기간은 띠를 그리지 않고 선택 원만 남겨요.
- 띠에는 모서리 반경을 주지 않아요. 둥근 마감은 위에 겹친 원이 만들어요.
- 포커스 링은 선택 원 자체가 아니라 같은 자리에 겹친 두 번째 가상 요소가 그려요. 선택 배경과 링이 서로를 덮지 않아요.
- 선택할 수 없는 날짜는 글자를 `foreground-disabled`로 낮추고 숫자에 취소선을 그어요. 배경은 칠하지 않고 요소를 숨기지도 않아요.
- 이번 달이 아닌 날짜는 값을 보여주지 않고 빈 칸으로 둬요. 달마다 필요한 주 수만 그리고 항상 6줄을 확보하지 않아요.
- 요일 머리글은 `foreground-muted`에 medium 굵기를 써요. 숫자에는 `tabular-nums`를 켜요. 주말에 다른 색을 주지 않아요.
- 격자는 표가 아니라 `role="grid"`, `role="row"`, `role="gridcell"`로 짜고 안쪽 버튼이 실제 조작을 받아요. 요일 머리글은 `role="columnheader"`이고 짧은 표기는 `aria-hidden`, 긴 이름은 `aria-label`로 넣어요.
- 포커스는 roving tabindex로 하나만 0을 갖고, 화살표는 하루와 한 주, PageUp과 PageDown은 한 달, Shift를 더하면 한 해를 움직여요. Home과 End는 그 주의 처음과 끝으로 가요.
- 연도와 월은 머리글 라벨을 누르면 열리는 스크롤 패널로 고쳐요. 패널이 열려 있는 동안 격자는 감추고 이전과 다음 버튼도 잠가요.
- 패널의 값은 스크롤이 멈춘 뒤에 확정하고, 달력 본체에는 패널을 닫을 때 한 번에 반영해요.
- 날짜 계산은 시간과 시간대를 담지 않는 연월일 세 값으로만 다뤄요. `Intl` 포매터에 넘길 때만 UTC 자정 `Date`로 바꿔요.
- 로케일의 첫 요일과 요일 이름, 월 이름, 숫자 표기는 모두 `Intl`에서 읽어요. 고정 배열을 두지 않아요.

### Do Not Adopt

- SEED의 `DatePicker` 컴포넌트와 `useDatePicker` 훅 자체는 가져오지 않아요. 저장소가 필요한 범위는 하루 선택과 월 선택, 그리고 두 가지의 기간 선택뿐이라 직접 구현이 더 작아요.
- SEED가 쓰는 `@internationalized/date`는 도입하지 않아요. 필요한 계산은 더하기와 비교, 그 달의 날짜 수뿐이라 `Date.UTC`로 충분해요.
- wheel 컬럼의 무한 반복과 포인터 관성, 지시자 경계에서 글자색을 섞는 그라디언트는 옮기지 않아요. 값의 범위가 유한하고 화면이 데스크톱 위주라 네이티브 스크롤 스냅과 정지 감지만으로 충분해요.
- `TwoMonthDatePicker`, `WeekDatePicker`, `ContinuousDatePicker` 같은 배치 변형은 필요한 화면이 없어서 만들지 않아요.
- 42px과 3px 같은 고정 픽셀 값은 그대로 옮기지 않아요. 저장소의 `dimension` 눈금에 맞춰 36px 원을 40px 칸 안에 그려요.
- 조건 함수 배열(`constraints`)로 날짜를 막는 구조는 쓰지 않아요. 지금 필요한 제약은 최소와 최대 날짜뿐이에요.
- 기간 선택에서 두 번째 클릭 전에 마우스를 올린 곳까지 미리 칠하는 동작은 SEED에도 없어요. 저장소도 넣지 않아요.
- 셀의 hover 규칙은 SEED 토큰 명세에 없어요. 저장소는 기존 동작을 유지하려고 `background-transparent-pressed`를 써요. 근거가 없는 부분이라 명세를 따랐다고 적지 않아요.

### Provenance

- SEED는 Apache-2.0 라이선스예요. 코드를 복사하지 않고 시각 규칙과 상태 이름, 접근성 구조만 참고했어요.
- 확인한 커밋은 `412b34e21257e33834fa97197f6b375883987dfc`예요.

### Local Evidence

- `packages/design-system/src/components/date-picker/calendar-date.ts`가 연월일 세 값만 다루는 날짜 계산을 담고 있어요. 외부 날짜 라이브러리를 쓰지 않아요.
- `packages/design-system/src/components/date-picker/grids.tsx`가 `role="grid"` 구조와 키보드 이동, 상태 데이터 속성을 담고 있어요.
- `packages/design-system/src/components/date-picker/wheel.tsx`가 스크롤 스냅으로 연도와 월을 고르는 패널이에요.
- `packages/design-system/src/components/date-picker/date-picker.module.css`가 원형 셀, 반전 선택 색, 가상 요소 기간 띠, 취소선 비활성 표시를 담고 있어요.
- `packages/design-system/src/components/date-picker/date-picker.test.tsx`가 네 가지 피커의 트리거와 격자 구성, 경계 밖 날짜, 키보드 이동, 연월 패널, 기간 선택을 확인해요.
- `apps/web/src/routes/-insights-range-picker.tsx`가 이력서 인사이트에서 기간을 고르는 실제 사용처예요.
