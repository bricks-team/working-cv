import { Stack, Textarea } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function TextareaCatalog() {
  return (
    <Stack gap="x3" style={{ maxWidth: "calc(var(--spacing) * 110)" }}>
      <Textarea aria-label="Bio" placeholder="Write a short bio" stretch />
      <Textarea aria-label="Disabled" defaultValue="Unavailable" disabled stretch />
    </Stack>
  );
}

const meta = { title: "Catalog/Textarea", component: TextareaCatalog } satisfies Meta<
  typeof TextareaCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
