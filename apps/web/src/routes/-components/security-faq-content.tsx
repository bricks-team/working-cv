import { Box } from "@working-cv/design-system";
import { ChevronDownIcon } from "@working-cv/icon";
import { m } from "~/paraglide/messages";

export function SecurityFaqContent() {
  const items = [
    [m.faq_private_cv_question(), m.faq_private_cv_answer()],
    [m.faq_database_question(), m.faq_database_answer()],
    [m.faq_e2e_question(), m.faq_e2e_answer()],
    [m.faq_access_question(), m.faq_access_answer()],
    [m.faq_public_question(), m.faq_public_answer()],
    [m.faq_devices_question(), m.faq_devices_answer()],
    [m.faq_guarantee_question(), m.faq_guarantee_answer()],
    [m.faq_user_question(), m.faq_user_answer()],
  ] as const;

  return (
    <article aria-labelledby="faq-heading">
      <h1 className="text-balance font-semibold text-2xl text-text-primary" id="faq-heading">
        {m.faq_title()}
      </h1>
      <p className="mt-3 max-w-xl text-base text-text-secondary leading-relaxed">
        {m.faq_description()}
      </p>

      <Box className="mt-8 border-border border-t">
        {items.map(([question, answer]) => (
          <details className="group border-border border-b" key={question}>
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-base text-text-primary outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
              <span>{question}</span>
              <ChevronDownIcon
                aria-hidden="true"
                className="shrink-0 text-icon-secondary transition-transform group-open:rotate-180"
                size={16}
              />
            </summary>
            <p className="max-w-xl pb-5 text-sm text-text-secondary leading-relaxed">{answer}</p>
          </details>
        ))}
      </Box>
    </article>
  );
}
