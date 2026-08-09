import { Field, HelpBubble, HStack, IconButton } from "@working-cv/design-system";
import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { m } from "~/paraglide/messages";

export function MarkdownFieldHeader({ label }: { readonly label: string }) {
  return (
    <Field.Header>
      <HStack align="center" gap="x1">
        <Field.Label>{label}</Field.Label>
        <HelpBubble.Root>
          <HelpBubble.Trigger
            closeDelay={100}
            delay={200}
            openOnHover
            render={
              <IconButton
                aria-label={m.resume_markdown_help_label()}
                className="text-foreground-muted"
                icon={<CircleQuestionMarkIcon />}
                size="xsmall"
              />
            }
          />
          <HelpBubble.Content>{m.resume_markdown_help()}</HelpBubble.Content>
        </HelpBubble.Root>
      </HStack>
    </Field.Header>
  );
}
