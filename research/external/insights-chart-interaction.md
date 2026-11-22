# Insights chart interaction

- Reviewed: 2026-10-05

### Sources

- [Recharts Tooltip](https://recharts.github.io/en-US/api/Tooltip/)
- [github.com Recharts and accessibility](https://github.com/recharts/recharts/wiki/Recharts-and-accessibility)

### Adopt

- Hover or click shows bucket date, weekday, and views. Hourly buckets include local time. Daily buckets retain server UTC dates.
- Keyboard focus exposes the same information. Arrow keys select adjacent buckets.
- Clicked information remains after pointer departure and closes on Escape or outside interaction.

### Do Not Adopt

- Do not add Recharts for a simple bar chart. Existing HelpBubble owns positioning and popup behavior.

### Provenance

- Public documentation informs behavior only. No Recharts source or visual assets are copied.

### Local Evidence

- `apps/web/src/routes/-insights-views-chart.tsx`
- `apps/web/e2e/insights.spec.ts`
