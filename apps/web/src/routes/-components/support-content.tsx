import { Link } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";

export const SUPPORT_EMAIL = "support@working.cv";
export const SUPPORT_PHONE = "+82-10-6454-9806";

/** Registered identifiers must match the business registration, so they stay untranslated. */
const OPERATOR_NAME = "나일론브릭스";
const OPERATOR_ADDRESS = "대한민국 서울특별시 송파구 석촌동 175-12";
const OPERATOR_REGISTRATION = "866-25-01886";

export function SupportContent({ locale }: { readonly locale: Locale }) {
  const contactRows = [
    [m.support_contact_operator({}, { locale }), OPERATOR_NAME],
    [m.support_contact_registration({}, { locale }), OPERATOR_REGISTRATION],
    [m.support_contact_address({}, { locale }), OPERATOR_ADDRESS],
  ] as const;

  return (
    <article aria-labelledby="support-heading">
      <h1 className="text-balance font-semibold text-2xl text-text-primary" id="support-heading">
        {m.support_title({}, { locale })}
      </h1>
      <p className="mt-3 max-w-xl text-base text-text-secondary leading-relaxed">
        {m.support_description({}, { locale })}
      </p>

      <section aria-labelledby="support-contact-heading" className="mt-10">
        <h2 className="text-label font-semibold text-text-primary" id="support-contact-heading">
          {m.support_contact_title({}, { locale })}
        </h2>
        <p aria-hidden="true" className="mt-dimension-2 h-px bg-border" />
        <Box className="mt-dimension-4 rounded-container border border-border bg-background-layer-elevated p-5">
          <dl className="grid grid-cols-1 gap-dimension-3 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-dimension-6">
            <dt className="text-text-tertiary">{m.support_contact_email({}, { locale })}</dt>
            <dd className="m-0 text-text-primary">
              <a
                className="rounded-control-small underline underline-offset-2 outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
                href={`mailto:${SUPPORT_EMAIL}`}
              >
                {SUPPORT_EMAIL}
              </a>
            </dd>
            <dt className="text-text-tertiary">{m.support_contact_phone({}, { locale })}</dt>
            <dd className="m-0 text-text-primary">
              <a
                className="rounded-control-small underline underline-offset-2 outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
                href={`tel:${SUPPORT_PHONE.replaceAll("-", "")}`}
              >
                {SUPPORT_PHONE}
              </a>
            </dd>
            {contactRows.map(([label, value]) => (
              <Box className="contents" key={label}>
                <dt className="text-text-tertiary">{label}</dt>
                <dd className="m-0 text-text-primary">{value}</dd>
              </Box>
            ))}
          </dl>
          <p className="mt-dimension-4 text-body-small text-text-secondary">
            {m.support_response_note({}, { locale })}
          </p>
        </Box>
      </section>

      <section aria-labelledby="support-rights-heading" className="mt-12">
        <h2 className="text-label font-semibold text-text-primary" id="support-rights-heading">
          {m.support_rights_title({}, { locale })}
        </h2>
        <p aria-hidden="true" className="mt-dimension-2 h-px bg-border" />
        <p className="mt-dimension-4 text-sm text-text-secondary leading-relaxed">
          {m.support_rights_description({}, { locale })}
        </p>
        <ul className="mt-dimension-4 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          <li className="rounded-container border border-border bg-background-layer-elevated p-5">
            <h3 className="font-medium text-base text-text-primary">
              {m.support_rights_export({}, { locale })}
            </h3>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {m.support_rights_export_description({}, { locale })}
            </p>
          </li>
          <li className="rounded-container border border-border bg-background-layer-elevated p-5">
            <h3 className="font-medium text-base text-text-primary">
              {m.support_rights_delete({}, { locale })}
            </h3>
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">
              {m.support_rights_delete_description({}, { locale })}
            </p>
          </li>
        </ul>
        <p className="mt-dimension-4 text-sm text-text-secondary">
          <Link
            className="rounded-control-small underline underline-offset-2 outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.privacy}
          >
            {m.support_rights_privacy_link({}, { locale })}
          </Link>
        </p>
      </section>

      <section aria-labelledby="support-report-heading" className="mt-12">
        <h2 className="text-label font-semibold text-text-primary" id="support-report-heading">
          {m.support_report_title({}, { locale })}
        </h2>
        <p aria-hidden="true" className="mt-dimension-2 h-px bg-border" />
        <p className="mt-dimension-4 text-sm text-text-secondary leading-relaxed">
          {m.support_report_description({}, { locale })}
        </p>
      </section>
    </article>
  );
}
