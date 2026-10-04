import { motion, useReducedMotion } from "motion/react";
import { m } from "~/paraglide/messages";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { AuthForms } from "./auth-forms";

export function LoginContent({ callbackUrl }: { callbackUrl?: string }) {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <FocusedPageShell aria-labelledby="login-title" contentSize="narrow">
      <motion.h1
        className="text-balance text-center text-heading font-semibold text-text-primary"
        id="login-title"
        {...fadeIn(0, reducedMotion)}
      >
        {m.login_title()}
      </motion.h1>

      <motion.div className="mt-7" {...fadeIn(0.1, reducedMotion)}>
        <AuthForms callbackUrl={callbackUrl} />
      </motion.div>
    </FocusedPageShell>
  );
}

export function LoginSkeleton() {
  return (
    <>
      <output aria-busy="true" className="sr-only">
        {m.login_loading()}
      </output>
      <FocusedPageShell contentSize="narrow">
        <LayoutSkeleton>
          <h1 className="text-balance text-center text-heading font-semibold text-text-primary">
            {m.login_title()}
          </h1>
          <div className="mt-7">
            <AuthForms />
          </div>
        </LayoutSkeleton>
      </FocusedPageShell>
    </>
  );
}
