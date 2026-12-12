import { Button, Flex, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { Link } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { m } from "~/paraglide/messages";

export function HomeContent() {
  return (
    <FocusedPageShell aria-label={m.home_title()} contentSize="standard">
      <VStack align="center" className="text-center [&:lang(ko)]:break-keep">
        <div>
          <WorkingCvWordmark className="h-dimension-5 w-auto md:h-dimension-6" />
        </div>
        <h1 className="mt-dimension-12 text-balance font-semibold text-title text-foreground-neutral">
          {m.home_title()}
        </h1>

        <p className="mt-dimension-6 text-balance text-body text-foreground-muted">
          {m.home_subtitle()}
        </p>

        <Flex align="center" className="mt-dimension-10" gap="x4" justify="center" wrap="wrap">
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
        </Flex>
      </VStack>
    </FocusedPageShell>
  );
}
