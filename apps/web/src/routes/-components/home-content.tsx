import { Button, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { Link } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { m } from "~/paraglide/messages";

export function HomeContent() {
  return (
    <FocusedPageShell aria-label={m.home_title()} contentSize="standard">
      <VStack align="center">
        <div>
          <WorkingCvWordmark className="h-5 w-auto md:h-6" />
        </div>
        <h1 className="mt-12 text-balance break-keep text-center font-semibold text-2xl text-text-primary md:text-[26px]">
          {m.home_title()}
        </h1>

        <p className="mt-6 text-balance break-keep text-center text-md text-text-secondary leading-[1.4] md:text-[17px]">
          {m.home_subtitle()}
        </p>

        <div className="mt-10 flex items-center gap-4">
          <Button.Link
            className="min-w-28"
            render={<Link to={routes.dashboard} />}
            shape="rounded"
            size="large"
          >
            {m.home_get_started()}
          </Button.Link>
          <Button.Link
            className="min-w-28 bg-surface-subtle"
            render={<Link to="/explore" />}
            shape="rounded"
            size="large"
            variant="ghost"
          >
            {m.home_explore()}
          </Button.Link>
        </div>
      </VStack>
    </FocusedPageShell>
  );
}
