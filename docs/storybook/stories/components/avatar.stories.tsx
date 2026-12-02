import { Avatar, Stack } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function AvatarCatalog() {
  return (
    <Stack direction="row" gap="x3" align="center">
      {(["24", "32", "36", "40", "56"] as const).map((size) => (
        <Avatar key={size} size={size} aria-label={`Avatar ${size}`} role="img">
          <Avatar.Fallback>WC</Avatar.Fallback>
        </Avatar>
      ))}
    </Stack>
  );
}

const meta = { title: "Catalog/Avatar", component: AvatarCatalog } satisfies Meta<
  typeof AvatarCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
