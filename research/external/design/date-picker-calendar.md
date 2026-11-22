# Calendar cells and date calculation

- Reviewed: 2026-08-22

### Sources

- [seed-design.io date picker](https://seed-design.io/react/components/date-picker)
- [seed-design.io date picker](https://seed-design.io/components/date-picker)
- [github.com DatePicker.tsx](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/DatePicker/DatePicker.tsx)
- [SEED date-picker CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/recipes/date-picker.css)
- [github.com useDatePicker.ts](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/useDatePicker.ts)
- [github.com date.ts](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/date-picker/src/date.ts)
- [github.com useWheelPickerColumn.tsx](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/wheel-picker/src/useWheelPickerColumn.tsx)

### Adopt

- Use circular selected cells, inverted neutral colors, and connected range bands. Local CSS owns exact state styles.
- Use a named table, roving tabindex, and day, week, month, and year keyboard navigation.
- Use native scroll snap in month and year panels with a fixed number of choices. When a panel closes, apply its value.
- Calculate timezone-free year, month, and day values. Use Intl for locale week starts and labels.

### Do Not Adopt

- Do not import SEED's DatePicker, headless hooks, or `@internationalized/date`. Local day, month, and range requirements fit Date.UTC calculations.
- Do not add infinite wheels, pointer inertia, boundary gradients, unused layouts, or arrays of constraint functions.
- Use local dimensions: a 36px circle in a 40px cell. Support minimum and maximum constraints only.
- Do not preview a range on hover before the second click.
- Cell hover uses the existing local pressed-transparent token. SEED does not establish that behavior.

### Provenance

- SEED uses Apache-2.0. The reviewed commit is `412b34e21257e33834fa97197f6b375883987dfc`.
- Only visual rules, state names, and accessibility structure inform the independent implementation. No code is copied.

### Local Evidence

- `packages/design-system/src/components/date-picker/calendar-date.ts`
- `packages/design-system/src/components/date-picker/grids.tsx`
- `packages/design-system/src/components/date-picker/wheel.tsx`
- `packages/design-system/src/components/date-picker/date-picker.module.css`
- `packages/design-system/src/components/date-picker/calendar-date.test.ts`
- `packages/design-system/src/components/date-picker/date-picker.test.tsx`
- `apps/web/src/routes/-insights-range-picker.tsx`
