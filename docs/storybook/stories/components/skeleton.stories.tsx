import { Skeleton, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function SkeletonCatalog() {
  return (
    <Stack gap="x3">
      <Skeleton className="h-3 w-40" radius="8" />
      <Skeleton className="h-control-height-large w-full" radius="10" />
      <Skeleton className="h-12 w-full" radius="16" tone="accent" />
      <Skeleton className="size-12" radius="full" />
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
