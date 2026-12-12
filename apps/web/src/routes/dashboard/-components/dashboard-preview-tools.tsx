import { Link } from "@tanstack/react-router";
import type { CvDocument } from "@working-cv/cv-document";
import { CheckIcon } from "@working-cv/icon";
import { useId } from "react";
import { Box, Button } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { cvCompletionSteps } from "~/lib/cv-review";
import { m } from "~/paraglide/messages";
import type { DashboardEditorSection } from "./dashboard-sections";

export function DashboardPreviewTools({
  document,
  onSectionChange,
}: {
  readonly document: CvDocument;
  readonly onSectionChange: (section: DashboardEditorSection) => void;
}) {
  const titleId = useId();
  const completion = cvCompletionSteps(document);
  const experienceSection = (["positions", "educations", "projects", "openSource"] as const).find(
    (section) => document.sectionLayout.some(({ id, enabled }) => id === section && enabled),
  );
  const steps = [
    {
      done: completion.profile,
      label: m.dashboard_onboarding_profile(),
      section: "profile" as const,
    },
    ...(experienceSection
      ? [
          {
            done: completion.experience,
            label: m.dashboard_onboarding_experience(),
            section: experienceSection,
          },
        ]
      : []),
    {
      done: completion.contact,
      label: m.dashboard_onboarding_contact(),
      section: "profile" as const,
    },
  ];
  const completed = steps.filter(({ done }) => done).length;
  if (completed === steps.length) return null;
  return (
    <Box className="mt-dimension-4">
      <section
        aria-labelledby={titleId}
        className="rounded-container border border-stroke-neutral p-dimension-5"
      >
        <h2 className="font-semibold text-label" id={titleId}>
          {m.dashboard_onboarding_title()}
        </h2>
        <p className="mt-dimension-1 text-body-small text-foreground-muted">
          {m.dashboard_onboarding_progress({ completed, total: steps.length })}
        </p>
        <progress
          aria-labelledby={titleId}
          className="mt-dimension-2 block h-dimension-1-5 w-full accent-foreground-neutral"
          max={steps.length}
          value={completed}
        />
        <ul className="-mx-dimension-3 mt-dimension-2 space-y-dimension-1">
          {steps.map((step) => (
            <li className="flex" key={step.section + step.label}>
              <Button
                className="h-auto min-h-control-height-medium w-full min-w-0 justify-start whitespace-normal py-dimension-2 text-left wrap-anywhere"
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
        <Button.Link
          className="mt-dimension-2 h-auto min-h-control-height-medium whitespace-normal py-dimension-2 text-center wrap-anywhere"
          render={<Link to={routes.dashboard} search={{ section: "settings", tab: "data" }} />}
          variant="outline"
        >
          {m.dashboard_onboarding_import()}
        </Button.Link>
      </section>
    </Box>
  );
}
