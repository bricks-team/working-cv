import { Link } from "@tanstack/react-router";
import { Box, Flex } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import type { ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { LegalLanguageSelector } from "./legal-language-selector";

type DocumentPageProps =
  | { readonly children: ReactNode; readonly markdown?: never }
  | { readonly children?: never; readonly markdown: string };

export function DocumentPage({ children, markdown }: DocumentPageProps) {
  return (
    <Box className="flex min-h-dvh w-full flex-col bg-background-layer">
      <Box as="header" className="h-14 border-border border-b px-global-gutter">
        <Flex align="center" className="mx-auto h-full w-full max-w-4xl" justify="between">
          <Link aria-label={m.explore_home()} to="/">
            <WorkingCvWordmark className="h-3 w-auto" />
          </Link>
          <LegalLanguageSelector />
        </Flex>
      </Box>

      <Box className="mx-auto w-full max-w-2xl flex-1 px-global-gutter py-10 sm:py-14">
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

      <Box as="footer" className="border-border border-t px-global-gutter py-6">
        <Flex
          aria-label={m.information_navigation_label()}
          as="nav"
          className="mx-auto w-full max-w-2xl text-sm text-text-secondary"
          gap="x4"
          wrap="wrap"
        >
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.faq}
          >
            {m.information_faq()}
          </Link>
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.privacy}
          >
            {m.legal_privacy_policy_title()}
          </Link>
          <Link
            className="rounded-control-small outline-none [@media(hover:hover)]:hover:text-text-primary focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color"
            to={routes.legals.terms}
          >
            {m.legal_terms_title()}
          </Link>
        </Flex>
      </Box>
    </Box>
  );
}
