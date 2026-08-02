import type { Meta, StoryObj } from "@storybook/react";

const colors = [
  ["Layer", "--background-layer"],
  ["Neutral", "--background-neutral"],
  ["Brand", "--background-brand"],
  ["Critical", "--background-critical"],
] as const;

const typography = [
  ["Caption", "caption", "regular", "normal"],
  ["Body small", "body-small", "regular", "normal"],
  ["Body", "body", "regular", "normal"],
  ["Heading small", "heading-small", "medium", "tight"],
  ["Heading", "heading", "semibold", "tight"],
  ["Title", "title", "bold", "tight"],
] as const;

const radii = [
  ["None", "--radius-none"],
  ["Compact control", "--radius-control-small"],
  ["Control", "--radius-control"],
  ["Container", "--radius-container"],
  ["Overlay", "--radius-overlay"],
  ["Item", "--radius-item"],
  ["Navigation item", "--radius-navigation-item"],
  ["Pill", "--radius-pill"],
] as const;

function TokenOverview() {
  return (
    <div style={{ display: "grid", gap: "var(--dimension-6)" }}>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Semantic colors</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--dimension-3)" }}>
          {colors.map(([label, token]) => (
            <div key={token} style={{ width: 144 }}>
              <div
                style={{
                  height: 72,
                  border: "1px solid var(--stroke-neutral)",
                  borderRadius: "var(--radius-container)",
                  background: `var(${token})`,
                }}
              />
              <p>{label}</p>
              <code>{token}</code>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Scale</h2>
        <div style={{ display: "flex", alignItems: "end", gap: "var(--dimension-2)" }}>
          {[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
            <div
              key={step}
              title={`dimension-${step}`}
              style={{
                width: `var(--dimension-${step})`,
                height: `var(--dimension-${step})`,
                minWidth: 4,
                minHeight: 4,
                background: "var(--background-brand)",
              }}
            />
          ))}
        </div>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Typography</h2>
        <div style={{ display: "grid", gap: "var(--dimension-3)" }}>
          {typography.map(([label, size, weight, lineHeight]) => (
            <div key={size}>
              <div
                style={{
                  fontFamily: "var(--font-family-sans)",
                  fontSize: `var(--font-size-${size})`,
                  fontWeight: `var(--font-weight-${weight})`,
                  lineHeight: `var(--line-height-${lineHeight})`,
                }}
              >
                {label} — Design systems make product language consistent.
              </div>
              <code>{`--font-size-${size}`}</code>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Radius</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--dimension-3)" }}>
          {radii.map(([label, radius]) => (
            <div key={radius} style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  border: "1px solid var(--stroke-strong)",
                  borderRadius: `var(${radius})`,
                  background: "var(--background-neutral)",
                }}
              />
              <code>{label}</code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const meta = { title: "Foundation/Tokens", component: TokenOverview } satisfies Meta<
  typeof TokenOverview
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
