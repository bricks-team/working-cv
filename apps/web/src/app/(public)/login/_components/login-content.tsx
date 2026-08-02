"use client";

import { WorkingCvWordmark } from "@working-cv/icon";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "~/lib/i18n";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { AuthForms } from "../../../(protected)/dashboard/_components/auth-forms";

export function LoginContent() {
  const t = useTranslations("login");
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <FocusedPageShell aria-labelledby="login-title" contentSize="narrow">
      <motion.div className="flex justify-center" {...fadeIn(0, reducedMotion)}>
        <WorkingCvWordmark className="h-5 w-auto" />
      </motion.div>

      <motion.h1
        className="mt-8 text-balance text-center text-heading font-semibold text-text-primary"
        id="login-title"
        {...fadeIn(0.1, reducedMotion)}
      >
        {t("title")}
      </motion.h1>

      <motion.p
        className="mt-3 text-pretty text-center text-md text-text-secondary"
        {...fadeIn(0.2, reducedMotion)}
      >
        {t("subtitle")}
      </motion.p>

      <motion.div className="mt-8" {...fadeIn(0.3, reducedMotion)}>
        <AuthForms />
      </motion.div>

      <motion.p
        className="mt-8 text-center text-text-secondary text-xs"
        {...fadeIn(0.4, reducedMotion)}
      >
        {t("createAccount")}
      </motion.p>

      <motion.p
        className="mt-8 text-balance break-keep text-center text-text-tertiary text-xs leading-relaxed"
        {...fadeIn(0.5, reducedMotion)}
      >
        {t.rich("terms", {
          termsLink: (chunks) => (
            <a
              className="underline transition-colors duration-fast ease-easing-standard hover:text-text-secondary motion-reduce:transition-none"
              href={routes.legals.terms}
              rel="noopener noreferrer"
              target="_blank"
            >
              {chunks}
            </a>
          ),
          privacyLink: (chunks) => (
            <a
              className="underline transition-colors duration-fast ease-easing-standard hover:text-text-secondary motion-reduce:transition-none"
              href={routes.legals.privacy}
              rel="noopener noreferrer"
              target="_blank"
            >
              {chunks}
            </a>
          ),
        })}
      </motion.p>
    </FocusedPageShell>
  );
}
