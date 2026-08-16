import { Box } from "@working-cv/design-system";
import { ChevronDownIcon } from "@working-cv/icon";
import { m } from "~/paraglide/messages";

export function FaqContent() {
  const sections = [
    {
      items: [
        [m.faq_service_question(), m.faq_service_answer()],
        [m.faq_price_question(), m.faq_price_answer()],
        [m.faq_import_question(), m.faq_import_answer()],
        [m.faq_devices_question(), m.faq_devices_answer()],
      ],
      title: m.faq_section_service(),
    },
    {
      items: [
        [m.faq_visibility_question(), m.faq_visibility_answer()],
        [m.faq_pdf_question(), m.faq_pdf_answer()],
      ],
      title: m.faq_section_sharing(),
    },
    {
      items: [
        [m.faq_private_cv_question(), m.faq_private_cv_answer()],
        [m.faq_database_question(), m.faq_database_answer()],
        [m.faq_e2e_question(), m.faq_e2e_answer()],
        [m.faq_access_question(), m.faq_access_answer()],
        [m.faq_guarantee_question(), m.faq_guarantee_answer()],
        [m.faq_user_question(), m.faq_user_answer()],
      ],
      title: m.faq_section_security(),
    },
  ] as const;

  return (
    <article aria-labelledby="faq-heading">
      <h1 className="text-balance font-semibold text-2xl text-text-primary" id="faq-heading">
        {m.faq_title()}
      </h1>
      <p className="mt-3 max-w-xl text-base text-text-secondary leading-relaxed">
        {m.faq_description()}
      </p>

      {sections.map(({ items, title }) => (
        <section className="mt-10 first:mt-8" key={title}>
          <h2 className="font-semibold text-sm text-text-secondary">{title}</h2>
          <Box className="mt-3 border-border border-t">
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
                <p className="max-w-xl pb-5 text-sm text-text-secondary leading-relaxed">
                  {answer}
                </p>
              </details>
            ))}
          </Box>
        </section>
      ))}
    </article>
  );
}
