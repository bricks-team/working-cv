import { Stack, TextField } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function TextFieldCatalog() {
  return (
    <Stack gap="x3" style={{ maxWidth: "calc(var(--spacing) * 110)" }}>
      {(["xsmall", "small", "medium", "large", "xlarge", "xxlarge"] as const).map((size) => (
        <TextField
          key={size}
          aria-label={size}
          placeholder={`${size} text field`}
          size={size}
          stretch
        />
      ))}
    </Stack>
  );
}

const meta = { title: "Catalog/TextField", component: TextFieldCatalog } satisfies Meta<
  typeof TextFieldCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
