import { Button, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { ParaglideMessage } from "~/components/paraglide-message";
import { fadeIn } from "~/lib/animations";
import { m } from "~/paraglide/messages";

export function HomeContent() {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <FocusedPageShell aria-label={m.home_title()} contentSize="standard">
      <VStack align="center">
        <motion.div {...fadeIn(0, reducedMotion)}>
          <WorkingCvWordmark className="h-5 w-auto md:h-6" />
        </motion.div>
        <motion.h1
          className="mt-12 text-balance break-keep text-center font-semibold text-2xl text-text-primary md:text-[26px]"
          {...fadeIn(0.15, reducedMotion)}
        >
          {m.home_title()}
        </motion.h1>

        <motion.div
          className="mt-8 flex flex-col text-balance break-keep text-center text-md text-text-secondary leading-[1.4] md:text-[17px]"
          {...fadeIn(0.3, reducedMotion)}
        >
          <p>{m.home_subtitle()}</p>

          <p className="mt-4">
            <ParaglideMessage
              markup={{
                logo: () => (
                  <WorkingCvWordmark className="inline-block h-[0.6em] w-auto align-baseline" />
                ),
              }}
              message={m.home_tagline}
            />
          </p>
        </motion.div>

        <motion.div className="mt-12 flex items-center gap-4" {...fadeIn(0.45, reducedMotion)}>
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
            render={<Link params={{ username: "lee" }} to="/$username" />}
            shape="rounded"
            size="large"
            variant="ghost"
          >
            {m.home_explore()}
          </Button.Link>
        </motion.div>
      </VStack>
    </FocusedPageShell>
  );
}
