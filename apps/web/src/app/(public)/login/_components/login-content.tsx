"use client";

import { WorkingCvWordmark } from "@working-cv/icon";
import { motion, useReducedMotion } from "motion/react";
import { m } from "~/paraglide/messages";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { ParaglideMessage } from "~/components/paraglide-message";
import { fadeIn } from "~/lib/animations";
import { AuthForms } from "../../../(protected)/dashboard/_components/auth-forms";

export function LoginContent() {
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
        {m.login_title()}
      </motion.h1>

      <motion.p
        className="mt-3 text-pretty text-center text-md text-text-secondary"
        {...fadeIn(0.2, reducedMotion)}
      >
        {m.login_subtitle()}
      </motion.p>

      <motion.div className="mt-8" {...fadeIn(0.3, reducedMotion)}>
        <AuthForms />
      </motion.div>

      <motion.p
        className="mt-8 text-center text-text-secondary text-xs"
        {...fadeIn(0.4, reducedMotion)}
      >
        {m.login_create_account()}
      </motion.p>

      <motion.p
        className="mt-8 text-balance break-keep text-center text-text-tertiary text-xs leading-relaxed"
        {...fadeIn(0.5, reducedMotion)}
      >
        <ParaglideMessage
          markup={{
            terms_link: ({ children }) => (
              <a
                className="underline transition-colors duration-fast ease-easing-standard hover:text-text-secondary motion-reduce:transition-none"
                href={routes.legals.terms}
                rel="noopener noreferrer"
                target="_blank"
              >
                {children}
              </a>
            ),
            privacy_link: ({ children }) => (
              <a
                className="underline transition-colors duration-fast ease-easing-standard hover:text-text-secondary motion-reduce:transition-none"
                href={routes.legals.privacy}
                rel="noopener noreferrer"
                target="_blank"
              >
                {children}
              </a>
            ),
          }}
          message={m.login_terms}
        />
      </motion.p>
    </FocusedPageShell>
  );
}
