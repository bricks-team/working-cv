import { Grid } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function GridCatalog() {
  return (
    <Grid columns={3} gap="x2">
      {["One", "Two", "Three"].map((item) => (
        <Grid.Cell
          key={item}
          style={{ padding: "var(--dimension-3)", background: "var(--background-neutral)" }}
        >
          {item}
        </Grid.Cell>
      ))}
    </Grid>
  );
}
const meta = { title: "Catalog/Grid", component: GridCatalog } satisfies Meta<typeof GridCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
