import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { HelpBubble, IconButton } from "@working-cv/design-system";

export default {
  title: "Components/Help Bubble",
};

export function Default() {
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
