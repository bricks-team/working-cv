import { Button, Dialog } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function DialogCatalog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>Open dialog</Button>} />
      <Dialog.Content>
        <Dialog.Body>
          <Dialog.Title>Delete item?</Dialog.Title>
          <Dialog.Description>This action cannot be undone.</Dialog.Description>
          <Dialog.Close>Cancel</Dialog.Close>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}

const meta = { title: "Catalog/Dialog", component: DialogCatalog } satisfies Meta<
  typeof DialogCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
