import { Spinner, Stack } from "@working-cv/design-system";
import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react";

function SpinnerCatalog() {
  return (
    <Stack direction="row" gap="x4" align="center">
      <Spinner label="Small loading indicator" size="small" />
      <Spinner label="Medium loading indicator" />
      <Spinner label="Large loading indicator" size="large" />
    </Stack>
  );
}

function SpinnerMotionContract() {
  return (
    <Stack gap="x4">
      <Spinner label="Default duration loading indicator" />
      <Spinner
        label="Custom duration loading indicator"
        style={{ "--spinner-duration": "1s" } as CSSProperties}
      />
    </Stack>
  );
}

function SpinnerAccessibilityContract() {
  return (
    <Stack gap="x4">
      <Spinner aria-label="Uploading profile" />
      <span id="processing-label">Processing your profile</span>
      <Spinner aria-labelledby="processing-label" />
    </Stack>
  );
}

const meta = { title: "Catalog/Spinner", component: SpinnerCatalog } satisfies Meta<
  typeof SpinnerCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
export const MotionContract: Story = { render: () => <SpinnerMotionContract /> };
export const AccessibilityContract: Story = { render: () => <SpinnerAccessibilityContract /> };
