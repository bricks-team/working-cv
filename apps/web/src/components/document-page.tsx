import { Link } from "@tanstack/react-router";
import { Box, Flex } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { m } from "~/paraglide/messages";
import { LegalLanguageSelector } from "./legal-language-selector";

interface DocumentPageProps {
  readonly markdown: string;
}

export function DocumentPage({ markdown }: DocumentPageProps) {
  return (
    <Box className="min-h-dvh w-full bg-background-layer">
      <Box as="header" className="h-14 border-border border-b px-global-gutter">
        <Flex align="center" className="mx-auto h-full w-full max-w-4xl" justify="between">
          <Link aria-label={m.explore_home()} to="/">
            <WorkingCvWordmark className="h-3 w-auto" />
          </Link>
          <LegalLanguageSelector />
        </Flex>
      </Box>

      <Box as="main" className="mx-auto w-full max-w-2xl px-global-gutter py-10 sm:py-14">
        <article className="prose-article">
          <Markdown
            components={{
              table: ({ children, ...props }) => (
                <div className="overflow-x-auto">
                  <table {...props}>{children}</table>
                </div>
              ),
            }}
            remarkPlugins={[remarkGfm]}
            skipHtml
          >
            {markdown}
          </Markdown>
        </article>
      </Box>
    </Box>
  );
}
