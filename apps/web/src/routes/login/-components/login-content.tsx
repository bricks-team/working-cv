import { WorkingCvWordmark } from "@working-cv/icon";
import { motion, useReducedMotion } from "motion/react";
import { m } from "~/paraglide/messages";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { AuthForms } from "~/components/auth-forms";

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
    </FocusedPageShell>
  );
}
