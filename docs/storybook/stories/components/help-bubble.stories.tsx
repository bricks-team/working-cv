import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { HelpBubble, IconButton } from "@working-cv/design-system";
import type { Meta, StoryObj } from "@storybook/react";

function HelpBubbleExample() {
  return (
    <HelpBubble.Root>
      <HelpBubble.Trigger
        delay={200}
        openOnHover
        render={
          <IconButton
            aria-label="Formatting help"
            icon={<CircleQuestionMarkIcon />}
            size="xsmall"
          />
        }
      />
      <HelpBubble.Content>Supports line breaks, bold text, lists, and links.</HelpBubble.Content>
    </HelpBubble.Root>
  );
}

const meta = { title: "Components/Help Bubble", component: HelpBubbleExample } satisfies Meta<
  typeof HelpBubbleExample
>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Dark: Story = { parameters: { theme: "dark" } };
