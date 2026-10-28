import { Button, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { VariantTable } from "./variant-table";

function ButtonCatalog() {
  return (
    <Stack gap="x4">
      <VariantTable
        Component={Button}
        variantMap={{
          variant: ["primary", "secondary", "outline", "ghost", "critical"],
          size: ["xsmall", "small", "medium", "large", "xlarge", "xxlarge"],
        }}
      >
        Button
      </VariantTable>
      <Stack direction="row" gap="x2" wrap="wrap">
        <Button loading>Saving</Button>
        <Button disabled>Disabled</Button>
        <Button static variant="outline">
          Static press
        </Button>
        <Button variant="control">Form trigger</Button>
        <Button.Link render={<a href="#native-link" />}>Native link</Button.Link>
      </Stack>
    </Stack>
  );
}

const meta = { title: "Catalog/Button", component: ButtonCatalog } satisfies Meta<
  typeof ButtonCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
