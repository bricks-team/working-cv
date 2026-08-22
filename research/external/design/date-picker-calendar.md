# 달력 셀 시각 규칙

- Reviewed: 2026-08-22

### Sources

- [SEED DatePicker 문서](https://seed-design.io/react/components/date-picker)
- [SEED DatePicker 컴포넌트 소스](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/DatePicker/DatePicker.tsx)
- [SEED date-picker CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/qvism-preset/src/recipes/date-picker.ts)
- [SEED date-picker 컴포넌트 토큰](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/vars/component/date-picker.d.ts)
- [SEED date-picker headless 구현](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/useDatePicker.ts)

### Adopt

- 날짜 칸의 배경은 사각형이 아니라 원이에요. 셀은 격자 한 칸을 가득 채우고 그 안에 지름이 고정된 원을 겹쳐 그려요.
- 선택한 날짜는 브랜드 색이 아니라 반전 중립 색을 써요. 배경은 `background-neutral-inverted`, 글자는 `foreground-neutral-inverted`예요. 눌렀을 때와 hover는 `background-neutral-inverted-pressed`로 한 단계만 바꿔요.
- 오늘 날짜는 `background-neutral-weak` 원으로 표시하고 글자색은 그대로 둬요.
- 기간 선택의 띠는 셀 래퍼의 가상 요소로 그려요. 중간 날짜는 셀 좌우 끝까지 채우고, 시작 날짜는 가로 중앙에서 오른쪽 끝까지, 끝 날짜는 왼쪽 끝에서 가로 중앙까지만 채워요. 이렇게 하면 칸 사이가 끊기지 않고 양 끝은 선택 원이 마감 역할을 해요.
- 시작과 끝이 같은 하루짜리 기간은 띠를 그리지 않고 선택 원만 남겨요.
- 띠에는 모서리 반경을 주지 않아요. 둥근 마감은 위에 겹친 원이 만들어요.
- 선택할 수 없는 날짜는 글자를 `foreground-disabled`로 낮추고 숫자에 취소선을 그어요. 배경은 칠하지 않아요.
- 이번 달이 아닌 날짜는 값을 보여주지 않고 빈 칸으로 둬요.
- 요일 머리글은 `foreground-muted`에 medium 굵기를 써요. 숫자에는 `tabular-nums`를 켜서 자릿수가 흔들리지 않게 해요.
- 다크 모드는 컴포넌트 CSS가 아니라 의미 토큰이 테마별로 뒤집히는 방식으로만 처리해요.

### Do Not Adopt

- SEED의 `DatePicker` 컴포넌트와 `useDatePicker` 훅 자체는 가져오지 않아요. 저장소는 이미 `react-datepicker`로 팝오버, 키보드 이동, 로케일 처리를 하고 있어서 시각 규칙만 옮기는 편이 변경 폭이 작아요.
- 월과 연도를 고르는 wheel picker 오버레이는 쓰지 않아요. 저장소는 화살표 버튼과 별도의 `MonthPicker`로 같은 목적을 이미 채우고 있어요.
- `TwoMonthDatePicker`, `WeekDatePicker`, `ContinuousDatePicker` 같은 배치 변형은 필요한 화면이 없어서 만들지 않아요.
- 42px과 3px 같은 고정 픽셀 값은 그대로 옮기지 않아요. 저장소의 `dimension` 눈금에 맞춰 40px 원을 써요.
- 셀의 hover 규칙은 SEED 토큰 명세에 없어요. 저장소는 기존 동작을 유지하려고 `background-transparent-pressed`를 써요. 근거가 없는 부분이라 명세를 따랐다고 적지 않아요.

### Provenance

- SEED는 Apache-2.0 라이선스예요. 코드를 복사하지 않고 시각 규칙과 상태 이름만 참고했어요.
- 확인한 커밋은 `412b34e21257e33834fa97197f6b375883987dfc`예요.

### Local Evidence

- `packages/design-system/src/components/date-picker/date-picker.module.css`가 원형 셀, 반전 선택 색, 가상 요소 기간 띠, 취소선 비활성 표시를 담고 있어요.
- `packages/design-system/src/components/date-picker/date-picker.test.tsx`가 네 가지 피커의 트리거와 월 이동, 로케일 라벨을 확인해요.
- `apps/web/src/routes/-insights-range-picker.tsx`가 이력서 인사이트에서 기간을 고르는 실제 사용처예요.
