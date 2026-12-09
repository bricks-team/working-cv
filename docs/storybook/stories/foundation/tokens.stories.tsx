import type { Meta, StoryObj } from "@storybook/react";
import { Box, Flex, Grid } from "@working-cv/design-system";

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
    <Grid gap="x6">
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Semantic colors</h2>
        <Flex gap="x3" wrap="wrap">
          {colors.map(([label, token]) => (
            <Box key={token} style={{ width: "calc(var(--spacing) * 36)" }}>
              <Box
                style={{
                  height: "calc(var(--spacing) * 18)",
                  border: "1px solid var(--stroke-neutral)",
                  borderRadius: "var(--radius-container)",
                  background: `var(${token})`,
                }}
              />
              <p>{label}</p>
              <code>{token}</code>
            </Box>
          ))}
        </Flex>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Scale</h2>
        <Flex align="end" gap="x2">
          {[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
            <Box
              key={step}
              title={`dimension-${step}`}
              style={{
                width: `var(--dimension-${step})`,
                height: `var(--dimension-${step})`,
                minWidth: "var(--dimension-1)",
                minHeight: "var(--dimension-1)",
                background: "var(--background-brand)",
              }}
            />
          ))}
        </Flex>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Typography</h2>
        <Grid gap="x3">
          {typography.map(([label, size, weight, lineHeight]) => (
            <Box key={size}>
              <Box
                style={{
                  fontFamily: "var(--font-family-sans)",
                  fontSize: `var(--font-size-${size})`,
                  fontWeight: `var(--font-weight-${weight})`,
                  lineHeight: `var(--line-height-${lineHeight})`,
                }}
              >
                {label} — Design systems make product language consistent.
              </Box>
              <code>{`--font-size-${size}`}</code>
            </Box>
          ))}
        </Grid>
      </section>
      <section>
        <h2 style={{ fontSize: "var(--font-size-heading)", fontWeight: 600 }}>Radius</h2>
        <Flex gap="x3" wrap="wrap">
          {radii.map(([label, radius]) => (
            <Box key={radius} style={{ textAlign: "center" }}>
              <Box
                style={{
                  width: "calc(var(--spacing) * 18)",
                  height: "calc(var(--spacing) * 18)",
                  border: "1px solid var(--stroke-strong)",
                  borderRadius: `var(${radius})`,
                  background: "var(--background-neutral)",
                }}
              />
              <code>{label}</code>
            </Box>
          ))}
        </Flex>
      </section>
    </Grid>
  );
}

const meta = { title: "Foundation/Tokens", component: TokenOverview } satisfies Meta<
  typeof TokenOverview
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
