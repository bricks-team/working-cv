import { Button, EmptyState } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function EmptyStateCatalog() {
  return (
    <EmptyState
      action={<Button size="small">Add your first project</Button>}
      description="Your projects will appear here once you add them."
      title="No projects yet"
    />
  );
}

const meta = { title: "Catalog/EmptyState", component: EmptyStateCatalog } satisfies Meta<
  typeof EmptyStateCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
