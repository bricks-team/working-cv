import { Field, Stack, TextField, Textarea } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function FieldCatalog() {
  return (
    <Stack gap="x4" style={{ maxWidth: "calc(var(--spacing) * 110)" }}>
      <Field.Root name="displayName" required>
        <Field.Label>Display name</Field.Label>
        <TextField placeholder="Enter a name" stretch />
        <Field.Description>Shown on your public profile.</Field.Description>
      </Field.Root>
      <Field.Root invalid>
        <Field.Label>Bio</Field.Label>
        <Textarea defaultValue="Review this value." stretch />
        <Field.Error>Keep your bio under 160 characters.</Field.Error>
      </Field.Root>
    </Stack>
  );
}

const meta = { title: "Catalog/Field", component: FieldCatalog } satisfies Meta<
  typeof FieldCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
