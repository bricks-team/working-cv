import { Accordion } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";

export function FaqContent({ locale }: { readonly locale: Locale }) {
  const sections = [
    {
      items: [
        ["service", m.faq_service_question({}, { locale }), m.faq_service_answer({}, { locale })],
        ["price", m.faq_price_question({}, { locale }), m.faq_price_answer({}, { locale })],
        ["import", m.faq_import_question({}, { locale }), m.faq_import_answer({}, { locale })],
        ["devices", m.faq_devices_question({}, { locale }), m.faq_devices_answer({}, { locale })],
      ],
      title: m.faq_section_service({}, { locale }),
    },
    {
      items: [
        [
          "visibility",
          m.faq_visibility_question({}, { locale }),
          m.faq_visibility_answer({}, { locale }),
        ],
        ["pdf", m.faq_pdf_question({}, { locale }), m.faq_pdf_answer({}, { locale })],
      ],
      title: m.faq_section_sharing({}, { locale }),
    },
    {
      items: [
        [
          "private-cv",
          m.faq_private_cv_question({}, { locale }),
          m.faq_private_cv_answer({}, { locale }),
        ],
        [
          "database",
          m.faq_database_question({}, { locale }),
          m.faq_database_answer({}, { locale }),
        ],
        ["end-to-end", m.faq_e2e_question({}, { locale }), m.faq_e2e_answer({}, { locale })],
        ["access", m.faq_access_question({}, { locale }), m.faq_access_answer({}, { locale })],
        [
          "guarantee",
          m.faq_guarantee_question({}, { locale }),
          m.faq_guarantee_answer({}, { locale }),
        ],
        ["user", m.faq_user_question({}, { locale }), m.faq_user_answer({}, { locale })],
      ],
      title: m.faq_section_security({}, { locale }),
    },
  ] as const;

  return (
    <article aria-labelledby="faq-heading">
      <h1 className="text-balance font-semibold text-2xl text-text-primary" id="faq-heading">
        {m.faq_title({}, { locale })}
      </h1>
      <p className="mt-3 max-w-xl text-base text-text-secondary leading-relaxed">
        {m.faq_description({}, { locale })}
      </p>

      {sections.map(({ items, title }) => (
        <section className="mt-12 first:mt-10" key={title}>
          <h2 className="text-label font-semibold text-text-primary">{title}</h2>
          <p aria-hidden="true" className="mt-dimension-2 h-px bg-border" />
          <Accordion.Root multiple>
            {items.map(([value, question, answer]) => (
              <Accordion.Item key={value} value={value}>
                <Accordion.Header>
                  <Accordion.Trigger className="min-h-control-height-medium py-dimension-3 text-base sm:text-base">
                    <span>{question}</span>
                    <Accordion.Chevron />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Panel>
                  <div className="border-border border-l pl-dimension-5 pt-dimension-1">
                    <p className="max-w-2xl pb-dimension-6 text-sm text-text-secondary leading-relaxed">
                      {answer}
                    </p>
                  </div>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
      ))}
    </article>
  );
}
