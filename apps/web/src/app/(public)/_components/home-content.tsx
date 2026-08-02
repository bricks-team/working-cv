"use client";

import { Button } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { useTranslations } from "~/lib/i18n";

export function HomeContent() {
  const t = useTranslations("home");
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <FocusedPageShell aria-label={t("title")} contentSize="standard">
      <div className="flex flex-col items-center">
        <motion.div {...fadeIn(0, reducedMotion)}>
          <WorkingCvWordmark className="h-5 w-auto md:h-6" />
        </motion.div>
        <motion.h1
          className="mt-12 text-balance break-keep text-center font-semibold text-2xl text-text-primary md:text-[26px]"
          {...fadeIn(0.15, reducedMotion)}
        >
          {t("title")}
        </motion.h1>

        <motion.div
          className="mt-8 flex flex-col text-balance break-keep text-center text-md text-text-secondary leading-[1.4] md:text-[17px]"
          {...fadeIn(0.3, reducedMotion)}
        >
          <p>{t("subtitle")}</p>

          <p className="mt-4">
            {t.rich("tagline", {
              logo: () => (
                <WorkingCvWordmark className="inline-block h-[0.6em] w-auto align-baseline" />
              ),
            })}
          </p>
        </motion.div>

        <motion.div className="mt-12 flex items-center gap-4" {...fadeIn(0.45, reducedMotion)}>
          <Button.Link
            className="min-w-28"
            render={<Link to={routes.dashboard} />}
            shape="rounded"
            size="large"
          >
            {t("getStarted")}
          </Button.Link>
          <Button.Link
            className="min-w-28 bg-surface-subtle"
            render={<Link to={routes.login} />}
            shape="rounded"
            size="large"
            variant="ghost"
          >
            {t("explore")}
          </Button.Link>
        </motion.div>
      </div>
    </FocusedPageShell>
  );
}
