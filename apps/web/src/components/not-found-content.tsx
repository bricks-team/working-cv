"use client";

import { Button } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { FeedbackPageContent } from "./feedback-page-content";

interface NotFoundContentProps {
  description: string;
  goHome: string;
  title: string;
}

export function NotFoundContent({ title, description, goHome }: NotFoundContentProps) {
  return (
    <FeedbackPageContent
      actions={
        <Button.Link
          className="min-w-28"
          render={<a aria-label={goHome} href={routes.home} />}
          shape="rounded"
          size="large"
        >
          {goHome}
        </Button.Link>
      }
      description={description}
      title={title}
    />
  );
}
