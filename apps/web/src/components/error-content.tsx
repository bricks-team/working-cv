"use client";

import { Button } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { FeedbackPageContent } from "./feedback-page-content";

interface ErrorContentProps {
  description: string;
  goHome: string;
  retry: () => void;
  title: string;
  tryAgain: string;
}

export function ErrorContent({ title, description, tryAgain, goHome, retry }: ErrorContentProps) {
  return (
    <FeedbackPageContent
      actions={
        <>
          <Button className="min-w-28" onClick={retry} shape="rounded" size="large" type="button">
            {tryAgain}
          </Button>
          <Button.Link
            className="min-w-28 bg-surface-subtle"
            render={<a aria-label={goHome} href={routes.home} />}
            shape="rounded"
            size="large"
            variant="ghost"
          >
            {goHome}
          </Button.Link>
        </>
      }
      description={description}
      descriptionRole="alert"
      title={title}
    />
  );
}
