import { Skeleton, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function SkeletonCatalog() {
  return (
    <Stack gap="x3">
      <Skeleton height={32} radius="8" width={180} />
      <Skeleton height={16} radius="0" width={280} />
      <Skeleton height={48} radius="16" tone="accent" width="100%" />
      <Skeleton height={48} radius="full" width={48} />
    </Stack>
  );
}

const meta = { title: "Catalog/Skeleton", component: SkeletonCatalog } satisfies Meta<
  typeof SkeletonCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
