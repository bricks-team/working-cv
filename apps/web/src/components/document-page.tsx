import { Link } from "@tanstack/react-router";
import { Box, Flex } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { useEffect, useRef, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";
import { LegalLanguageSelector } from "./legal-language-selector";

type DocumentPageProps =
  | {
      readonly children: ReactNode;
      readonly locale: Locale;
      readonly markdown?: never;
      readonly onLocaleChange: (locale: Locale) => void;
      readonly title: string;
    }
  | {
      readonly children?: never;
      readonly locale: Locale;
      readonly markdown: string;
      readonly onLocaleChange: (locale: Locale) => void;
      readonly title: string;
    };

export function DocumentPage({
  children,
  locale,
  markdown,
  onLocaleChange,
  title,
}: DocumentPageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.title = title;
    pageRef.current?.setAttribute("data-document-page-ready", "");
  }, [title]);

  return (
    <Box className="flex min-h-dvh w-full flex-col bg-background-layer" lang={locale} ref={pageRef}>
      <Box as="header" className="h-14 border-border border-b">
        <Flex
          align="center"
          className="mx-auto h-full w-full max-w-4xl px-global-gutter"
          justify="between"
        >
          <Link aria-label={m.explore_home({}, { locale })} to="/">
            <WorkingCvWordmark className="h-3 w-auto" />
          </Link>
          <LegalLanguageSelector locale={locale} onLocaleChange={onLocaleChange} />
        </Flex>
      </Box>

      <Box className="mx-auto w-full max-w-4xl flex-1 px-global-gutter py-10 sm:py-14">
        {markdown ? (
          <article className="prose-article">
            <Markdown
              components={{
                table: ({ children: tableChildren, ...props }) => (
                  <div className="overflow-x-auto">
                    <table {...props}>{tableChildren}</table>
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
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.faq}
          >
            {m.information_faq({}, { locale })}
          </Link>
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.support}
          >
            {m.information_support({}, { locale })}
          </Link>
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.privacy}
          >
            {m.legal_privacy_policy_title({}, { locale })}
          </Link>
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.terms}
          >
            {m.legal_terms_title({}, { locale })}
          </Link>
        </Flex>
      </Box>
    </Box>
  );
}
