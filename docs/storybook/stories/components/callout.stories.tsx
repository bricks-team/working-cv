import { Callout, Stack } from "@working-cv/design-system";
import { CheckIcon } from "@working-cv/icon";
import type { Meta, StoryObj } from "@storybook/react";

function CalloutCatalog() {
  return (
    <Stack gap="x2">
      {(["neutral", "informative", "info", "warning", "critical"] as const).map((tone) => (
        <Callout
          key={tone}
          tone={tone}
          prefixIcon={tone === "informative" ? <CheckIcon size={16} /> : undefined}
        >
          {tone} feedback
        </Callout>
      ))}
    </Stack>
  );
}

const meta = { title: "Catalog/Callout", component: CalloutCatalog } satisfies Meta<
  typeof CalloutCatalog
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Light: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
