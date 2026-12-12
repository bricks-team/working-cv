# Calendar cells and date calculation

- Reviewed: 2026-08-22

## Sources

- [seed-design.io date picker](https://seed-design.io/react/components/date-picker)
- [seed-design.io date picker](https://seed-design.io/components/date-picker)
- [github.com DatePicker.tsx](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/DatePicker/DatePicker.tsx)
- [SEED date-picker CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/recipes/date-picker.css)
- [github.com useDatePicker.ts](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/useDatePicker.ts)
- [github.com date.ts](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/date.ts)
- [github.com useWheelPickerColumn.tsx](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/wheel-picker/src/useWheelPickerColumn.tsx)

## Adopt

Calendar-only values avoid timezone shifts across day and month boundaries.

## Do Not Adopt

Calendar arithmetic does not require an external wheel runtime. The selected cell dimensions and hover feedback are local choices.

## Provenance

- SEED uses Apache-2.0. The reviewed commit is `412b34e21257e33834fa97197f6b375883987dfc`.
- Only visual rules, state names, and accessibility structure inform the independent implementation. No code is copied.

## Local Evidence

- `packages/design-system/src/components/date-picker/calendar-date.ts`
- `packages/design-system/src/components/date-picker/grids.tsx`
- `packages/design-system/src/components/date-picker/wheel.tsx`
- `packages/design-system/src/components/date-picker/date-picker.module.css`
- `apps/web/src/routes/-insights-range-picker.tsx`
