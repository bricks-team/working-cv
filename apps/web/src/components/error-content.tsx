import { Button } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { FeedbackPageContent } from "./feedback-page-content";

export function ErrorContent({
  retry = () => window.location.reload(),
}: {
  readonly retry?: () => void;
}) {
  return (
    <FeedbackPageContent
      actions={
        <>
          <Button className="min-w-28" onClick={retry} shape="rounded" size="large" type="button">
            {m.error_try_again()}
          </Button>
          <Button.Link
            className="min-w-28 bg-surface-subtle"
            render={<a aria-label={m.error_go_home()} href={routes.home} />}
            shape="rounded"
            size="large"
            variant="ghost"
          >
            {m.error_go_home()}
          </Button.Link>
        </>
      }
      description={m.error_description()}
      descriptionRole="alert"
      title={m.error_title()}
    />
  );
}
