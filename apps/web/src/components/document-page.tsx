import { Link } from "@tanstack/react-router";
import { Box, Flex } from "@working-cv/design-system";
import type { ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";
import { LegalLanguageSelector } from "./legal-language-selector";
import { SiteHeader } from "./site-header";

type DocumentPageProps =
  | {
      readonly children: ReactNode;
      readonly locale: Locale;
      readonly markdown?: never;
      readonly onLocaleChange: (locale: Locale) => void;
    }
  | {
      readonly children?: never;
      readonly locale: Locale;
      readonly markdown: string;
      readonly onLocaleChange: (locale: Locale) => void;
    };

export function DocumentPage({ children, locale, markdown, onLocaleChange }: DocumentPageProps) {
  return (
    <Box className="flex min-h-dvh w-full flex-col bg-background-layer" lang={locale}>
      <SiteHeader homeLabel={m.explore_home({}, { locale })}>
        <LegalLanguageSelector locale={locale} onLocaleChange={onLocaleChange} />
      </SiteHeader>

      <Box className="mx-auto w-full max-w-4xl flex-1 px-global-gutter py-10 sm:py-14">
        {markdown ? (
          <article className="prose-article">
            <Markdown
              components={{
                h2: ({ children: heading }) => {
                  const numbered =
                    typeof heading === "string"
                      ? /^(?<number>\d+\.)\s+(?<title>.+)$/.exec(heading)?.groups
                      : null;
                  return numbered ? (
                    <h2 className="flex gap-dimension-1">
                      <span className="shrink-0">{numbered.number}</span>
                      <span>{numbered.title}</span>
                    </h2>
                  ) : (
                    <h2>{heading}</h2>
                  );
                },
                table: ({ children: tableChildren }) => (
                  <div className="mt-5">
                    <p className="mb-dimension-2 text-caption text-text-secondary sm:hidden">
                      {m.legal_table_scroll({}, { locale })}
                    </p>
                    <div className="overflow-x-auto rounded-container border border-border">
                      <table>{tableChildren}</table>
                    </div>
                  </div>
                ),
              }}
              remarkPlugins={[remarkGfm]}
              skipHtml
            >
              {markdown}
            </Markdown>
          </article>
        ) : (
          children
        )}
      </Box>

      <Box as="footer" className="border-border border-t py-6">
        <Flex
          aria-label={m.information_navigation_label({}, { locale })}
          as="nav"
          className="mx-auto w-full max-w-4xl px-global-gutter text-sm text-text-secondary"
          gap="x4"
          wrap="wrap"
        >
          <Link
            className="inline-flex min-h-6 items-center rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.faq}
          >
            {m.information_faq({}, { locale })}
          </Link>
          <Link
            className="inline-flex min-h-6 items-center rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.support}
          >
            {m.information_support({}, { locale })}
          </Link>
          <Link
            className="inline-flex min-h-6 items-center rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.privacy}
          >
            {m.legal_privacy_policy_title({}, { locale })}
          </Link>
          <Link
            className="inline-flex min-h-6 items-center rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.terms}
          >
            {m.legal_terms_title({}, { locale })}
          </Link>
        </Flex>
      </Box>
    </Box>
  );
}
