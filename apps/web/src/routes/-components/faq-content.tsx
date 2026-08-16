import { Accordion } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

export function FaqContent() {
  const sections = [
    {
      items: [
        ["service", m.faq_service_question(), m.faq_service_answer()],
        ["price", m.faq_price_question(), m.faq_price_answer()],
        ["import", m.faq_import_question(), m.faq_import_answer()],
        ["devices", m.faq_devices_question(), m.faq_devices_answer()],
      ],
      title: m.faq_section_service(),
    },
    {
      items: [
        ["visibility", m.faq_visibility_question(), m.faq_visibility_answer()],
        ["pdf", m.faq_pdf_question(), m.faq_pdf_answer()],
      ],
      title: m.faq_section_sharing(),
    },
    {
      items: [
        ["private-cv", m.faq_private_cv_question(), m.faq_private_cv_answer()],
        ["database", m.faq_database_question(), m.faq_database_answer()],
        ["end-to-end", m.faq_e2e_question(), m.faq_e2e_answer()],
        ["access", m.faq_access_question(), m.faq_access_answer()],
        ["guarantee", m.faq_guarantee_question(), m.faq_guarantee_answer()],
        ["user", m.faq_user_question(), m.faq_user_answer()],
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
          <Accordion.Root className="mt-3" multiple>
            {items.map(([value, question, answer]) => (
              <Accordion.Item key={value} value={value}>
                <Accordion.Header>
                  <Accordion.Trigger className="text-base sm:text-base">
                    <span>{question}</span>
                    <Accordion.Chevron />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel>
                  <p className="max-w-xl pb-5 text-sm text-text-secondary leading-relaxed">
                    {answer}
                  </p>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
      ))}
    </article>
  );
}
