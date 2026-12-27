import {
  cvDescriptionFormat,
  type CvDescriptionSection,
} from "@working-cv/cv-document/description-format";
import { Field, HelpBubble, IconButton } from "@working-cv/design-system";
import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { m } from "~/paraglide/messages";

export function CvDescriptionFieldLabel({
  label,
  section,
}: {
  readonly label: string;
  readonly section: CvDescriptionSection;
}) {
  if (cvDescriptionFormat[section] !== "markdown") return <Field.Label>{label}</Field.Label>;
  return (
    <Field.Header gap="x1" justify="start">
      <Field.Label>{label}</Field.Label>
      <HelpBubble.Root>
        <HelpBubble.Trigger
          closeDelay={100}
          delay={200}
          openOnHover
          render={
            <IconButton
              aria-label={m.resume_markdown_help_label()}
              className="-my-dimension-1 text-foreground-muted"
              icon={<CircleQuestionMarkIcon />}
              size="xsmall"
            />
          }
        />
        <HelpBubble.Content>{m.resume_markdown_help()}</HelpBubble.Content>
      </HelpBubble.Root>
    </Field.Header>
  );
}
