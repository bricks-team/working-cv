import type { CvDocument } from "@working-cv/cv-document";
import { CheckIcon } from "@working-cv/icon";
import { useId } from "react";
import { Box, Button, HStack } from "@working-cv/design-system";
import { cvCompletionSteps } from "~/lib/cv-review";
import { m } from "~/paraglide/messages";
import type { DashboardEditorSection } from "./dashboard-sections";

export function DashboardPreviewTools({
  document,
  onOpenPreview,
  onSectionChange,
}: {
  readonly document: CvDocument;
  readonly onOpenPreview: () => void;
  readonly onSectionChange: (section: DashboardEditorSection) => void;
}) {
  const titleId = useId();
  const completion = cvCompletionSteps(document);
  const completed = Object.values(completion).filter(Boolean).length;
  const steps = [
    {
      done: completion.profile,
      label: m.dashboard_onboarding_profile(),
      section: "profile" as const,
    },
    {
      done: completion.experience,
      label: m.dashboard_onboarding_experience(),
      section: "positions" as const,
    },
    {
      done: completion.contact,
      label: m.dashboard_onboarding_contact(),
      section: "profile" as const,
    },
  ];
  return (
    <Box className="mb-dimension-4">
      <HStack className="justify-end">
        <Button onClick={onOpenPreview} type="button" variant="outline">
          {m.dashboard_review_title()}
        </Button>
      </HStack>
      {completed < steps.length ? (
        <section
          aria-labelledby={titleId}
          className="mt-dimension-3 rounded-container border border-stroke-neutral p-dimension-4"
        >
          <h2 className="font-semibold text-label" id={titleId}>
            {m.dashboard_onboarding_title()}
          </h2>
          <p className="mt-dimension-1 text-body-small text-foreground-muted">
            {m.dashboard_onboarding_progress({ completed, total: steps.length })}
          </p>
          <progress
            aria-labelledby={titleId}
            className="mt-dimension-2 h-dimension-1-5 w-full accent-foreground-neutral"
            max={steps.length}
            value={completed}
          />
          <ul className="mt-dimension-2 space-y-dimension-1">
            {steps.map((step) => (
              <li key={step.section + step.label}>
                <Button
                  className="justify-start text-left"
                  prefix={
                    step.done ? (
                      <CheckIcon />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="size-dimension-3 rounded-pill border border-stroke-neutral"
                      />
                    )
                  }
                  onClick={() => onSectionChange(step.section)}
                  type="button"
                  variant="ghost"
                >
                  <span className={step.done ? "text-foreground-muted line-through" : undefined}>
                    {step.label}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-dimension-2 text-body-small text-foreground-muted">
            {m.dashboard_onboarding_import()}
          </p>
        </section>
      ) : null}
    </Box>
  );
}
