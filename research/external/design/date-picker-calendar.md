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

- 날짜 선택은 원형 셀과 반전 중립 색으로 표현하고 기간은 연결된 띠로 보여줘요. 정확한 상태별 스타일은 로컬 CSS가 소유해요.
- 달력은 접근 가능한 이름을 가진 table과 roving tabindex를 갖추고 날짜·주·월·연도 단위 키보드 이동을 지원해요.
- 연월 선택은 유한한 네이티브 스크롤 스냅 패널로 제공하고, 닫을 때 달력에 반영해요.
- 날짜는 시간대 없는 연월일로 계산하고 `Intl`로 로케일별 첫 요일과 표기를 읽어요.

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
- `packages/design-system/src/components/date-picker/grids.tsx`가 table 구조와 키보드 이동, 상태 데이터 속성을 담고 있어요.
- `packages/design-system/src/components/date-picker/wheel.tsx`가 스크롤 스냅으로 연도와 월을 고르는 패널이에요.
- `packages/design-system/src/components/date-picker/date-picker.module.css`가 원형 셀, 반전 선택 색, 가상 요소 기간 띠, 취소선 비활성 표시를 담고 있어요.
- `packages/design-system/src/components/date-picker/calendar-date.test.ts`가 윤년·월말·요일과 경계 계산을 확인하고, `date-picker.test.tsx`가 피커의 접근 가능한 트리거, 경계 밖 날짜, 키보드 이동, 연월 패널과 기간 선택을 확인해요.
- `apps/web/src/routes/-insights-range-picker.tsx`가 이력서 인사이트에서 기간을 고르는 실제 사용처예요.
