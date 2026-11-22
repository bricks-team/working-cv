# Chip tabs

- Reviewed: 2026-08-22

### Sources

- [github.com ChipTabs.tsx](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react/src/components/ChipTabs/ChipTabs.tsx)
- [github.com useTabs.ts](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/react-headless/tabs/src/useTabs.ts)
- [SEED chip-tabs CSS recipe](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/recipes/chip-tabs.css)
- [github.com base.css](https://github.com/daangn/seed-design/blob/412b34e21257e33834fa97197f6b375883987dfc/packages/css/base.css)
- [seed-design.io chip tabs](https://seed-design.io/react/components/chip-tabs)

### Adopt

- Use compound Root, List, Trigger, and Panel components with `value`, `defaultValue`, and `onValueChange`.
- Base UI Tabs owns tab roles, selected state, roving tabindex, and arrow navigation.
- Unselected chips use `background-neutral-weak` and its hover token. Selected chips use inverted-neutral background and pressed tokens.
- Theme-specific semantic pairs prevent incorrect dark hover colors. Limit hover rules to devices with hover support.
- Use pill radii and 8px gaps. For medium chips, use a 36px minimum height and 14px horizontal padding. For large chips, use 40px and 16px.
- Use medium weight. Disabled chips change cursor and opacity without another background token.

### Do Not Adopt

- Do not add unused swipe containers, outline variants, badges, or an Embla dependency for tabs.
- Do not copy vanilla-extract recipes, CSS layers, headless runtime, fluid font clamps, or external dimension scales.

### Provenance

- The reviewed SEED revision is `412b34e21257e33834fa97197f6b375883987dfc` under Apache-2.0.
- Local implementation uses API shape, accessibility, and semantic-state principles without copying source or CSS.

### Local Evidence

- `packages/design-system/src/components/chip-tab/chip-tab.tsx`
- `packages/design-system/src/components/chip-tab/chip-tab.test.tsx`
- `packages/design-system/tokens/semantic.css`
- `packages/design-system/tokens/dark.css`
