import { motion, useReducedMotion } from "motion/react";
import { Text } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { ParaglideMessage } from "~/components/paraglide-message";
import { routes } from "~/constants/routes";
import { fadeIn } from "~/lib/animations";
import { AuthForms } from "./auth-forms";

export function LoginContent() {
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

      <motion.p
        className="mt-3 text-pretty text-center text-md text-text-secondary"
        {...fadeIn(0.1, reducedMotion)}
      >
        {m.login_subtitle()}
      </motion.p>

      <motion.div className="mt-7" {...fadeIn(0.2, reducedMotion)}>
        <AuthForms />
      </motion.div>

      <motion.p
        className="mt-7 text-center text-text-secondary text-xs"
        {...fadeIn(0.3, reducedMotion)}
      >
        {m.login_create_account()}
      </motion.p>

      <motion.div className="mt-10" {...fadeIn(0.4, reducedMotion)}>
        <Text
          as="p"
          className="text-balance text-center text-text-tertiary"
          lineHeight="relaxed"
          size="caption"
        >
          <ParaglideMessage
            markup={{
              privacy_link: ({ children }) => (
                <a
                  className="whitespace-nowrap text-text-secondary underline underline-offset-2 transition-colors duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary motion-reduce:transition-none"
                  href={routes.legals.privacy}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {children}
                </a>
              ),
              terms_link: ({ children }) => (
                <a
                  className="whitespace-nowrap text-text-secondary underline underline-offset-2 transition-colors duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary motion-reduce:transition-none"
                  href={routes.legals.terms}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {children}
                </a>
              ),
            }}
            message={m.auth_agreement}
          />
        </Text>
      </motion.div>
    </FocusedPageShell>
  );
}
