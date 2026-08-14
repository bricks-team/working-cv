import { Button, Dialog } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function DialogCatalog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>Open dialog</Button>} />
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Delete item?</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>
          <Dialog.Description className="mt-0">This action cannot be undone.</Dialog.Description>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
        </Dialog.Footer>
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
