import { Link } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";

const SUPPORT_EMAIL = "support@working.cv";
const SUPPORT_PHONE = "+82-10-6454-9806";

const OPERATOR_NAME = "나일론브릭스";
const OPERATOR_ADDRESS = "대한민국 서울특별시 송파구 석촌동 175-12";
const OPERATOR_REGISTRATION = "866-25-01886";

const sectionHeadingClassName =
  "border-b border-stroke-neutral pb-dimension-2 text-balance font-semibold text-heading text-text-primary";

const cardClassName =
  "rounded-container border border-border bg-background-layer-elevated p-dimension-4 sm:p-dimension-5";

export function SupportContent({ locale }: { readonly locale: Locale }) {
  const contactRows = [
    [m.support_contact_email({}, { locale }), SUPPORT_EMAIL, `mailto:${SUPPORT_EMAIL}`],
    [
      m.support_contact_phone({}, { locale }),
      SUPPORT_PHONE,
      `tel:${SUPPORT_PHONE.replaceAll("-", "")}`,
    ],
    [m.support_contact_operator({}, { locale }), OPERATOR_NAME],
    [m.support_contact_registration({}, { locale }), OPERATOR_REGISTRATION],
    [m.support_contact_address({}, { locale }), OPERATOR_ADDRESS],
  ] as const;

  return (
    <article
      aria-labelledby="support-heading"
      className="flex flex-col gap-dimension-10 sm:gap-dimension-12"
    >
      <h1 className="text-balance font-semibold text-title text-text-primary" id="support-heading">
        {m.support_title({}, { locale })}
      </h1>
      <section aria-labelledby="support-contact-heading" className="flex flex-col gap-dimension-4">
        <h2 className={sectionHeadingClassName} id="support-contact-heading">
          {m.support_contact_title({}, { locale })}
        </h2>
        <Box className={cardClassName}>
          <dl className="grid grid-cols-1 gap-dimension-4 text-body-small sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-x-dimension-6 sm:gap-y-dimension-3">
            {contactRows.map(([label, value, href]) => (
              <div
                className="grid gap-y-dimension-1 sm:col-span-full sm:grid-cols-subgrid"
                key={label}
              >
                <dt className="text-text-tertiary">{label}</dt>
                <dd className="m-0 text-text-primary">
                  {href ? (
                    <a
                      className="rounded-control-small underline underline-offset-2 outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
                      href={href}
                    >
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-dimension-4 text-body-small text-text-secondary leading-relaxed">
            {m.support_response_note({}, { locale })}
          </p>
        </Box>
      </section>

      <section aria-labelledby="support-rights-heading" className="flex flex-col gap-dimension-4">
        <h2 className={sectionHeadingClassName} id="support-rights-heading">
          {m.support_rights_title({}, { locale })}
        </h2>
        <p className="text-body-small text-text-secondary leading-relaxed">
          {m.support_rights_description({}, { locale })}
        </p>
        <ul className="grid list-none grid-cols-1 gap-dimension-4 p-0 sm:grid-cols-2">
          <li className={cardClassName}>
            <h3 className="font-medium text-body text-text-primary">
              {m.support_rights_export({}, { locale })}
            </h3>
            <p className="mt-dimension-2 text-body-small text-text-secondary leading-relaxed">
              {m.support_rights_export_description({}, { locale })}
            </p>
          </li>
          <li className={cardClassName}>
            <h3 className="font-medium text-body text-text-primary">
              {m.support_rights_delete({}, { locale })}
            </h3>
            <p className="mt-dimension-2 text-body-small text-text-secondary leading-relaxed">
              {m.support_rights_delete_description({}, { locale })}
            </p>
          </li>
        </ul>
        <p className="text-body-small text-text-secondary">
          <Link
            className="rounded-control-small underline underline-offset-2 outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.privacy}
          >
            {m.support_rights_privacy_link({}, { locale })}
          </Link>
        </p>
      </section>

      <section aria-labelledby="support-report-heading" className="flex flex-col gap-dimension-4">
        <h2 className={sectionHeadingClassName} id="support-report-heading">
          {m.support_report_title({}, { locale })}
        </h2>
        <p className="text-body-small text-text-secondary leading-relaxed">
          {m.support_report_description({}, { locale })}
        </p>
      </section>
    </article>
  );
}
