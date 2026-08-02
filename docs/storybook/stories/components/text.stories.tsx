import { Stack, Text } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function TextCatalog() {
  return (
    <Stack gap="x2">
      <Text size="caption">Caption</Text>
      <Text size="body">Body</Text>
      <Text size="heading" weight="semibold">
        Heading
      </Text>
      <Text size="title" weight="bold">
        Title
      </Text>
    </Stack>
  );
}
const meta = { title: "Catalog/Text", component: TextCatalog } satisfies Meta<typeof TextCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
