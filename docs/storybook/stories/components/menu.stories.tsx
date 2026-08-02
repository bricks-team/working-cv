import { Button, Menu } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";

function MenuCatalog() {
  const [showCompleted, setShowCompleted] = useState(true);
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button variant="secondary">Open menu</Button>} />
      <Menu.Content>
        <Menu.Group>
          <Menu.GroupLabel>Visibility</Menu.GroupLabel>
          <Menu.CheckboxItem checked={showCompleted} onCheckedChange={setShowCompleted}>
            Show completed
          </Menu.CheckboxItem>
          <Menu.CheckboxItem defaultChecked>Include drafts</Menu.CheckboxItem>
        </Menu.Group>
        <Menu.Separator />
        <Menu.Item>Settings</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

const meta = { title: "Catalog/Menu", component: MenuCatalog } satisfies Meta<typeof MenuCatalog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
