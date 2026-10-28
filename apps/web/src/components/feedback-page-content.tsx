import { WorkingCvWordmark } from "@working-cv/icon";
import type { ReactNode } from "react";
import { FocusedPageShell } from "./focused-page-shell";

interface FeedbackPageContentProps {
  actions: ReactNode;
  description: string;
  descriptionRole?: "alert";
  title: string;
}

export function FeedbackPageContent({
  actions,
  description,
  descriptionRole,
  title,
}: FeedbackPageContentProps) {
  return (
    <FocusedPageShell aria-label={title} contentSize="standard">
      <div className="page-enter flex justify-center">
        <WorkingCvWordmark className="h-5 w-auto" />
      </div>

      <h1 className="page-enter mt-12 text-balance break-keep text-center font-semibold text-text-primary text-title">
        {title}
      </h1>

      <p
        className="page-enter mx-auto mt-4 max-w-md text-balance break-keep text-center text-body-small text-foreground-muted"
        role={descriptionRole}
      >
        {description}
      </p>

      <div className="page-enter mt-8 flex flex-wrap items-center justify-center gap-3">
        {actions}
      </div>
    </FocusedPageShell>
  );
}
