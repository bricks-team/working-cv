import { Box } from "@working-cv/design-system";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LegalLanguageSelector } from "./legal-language-selector";

interface DocumentPageProps {
  readonly markdown: string;
}

export function DocumentPage({ markdown }: DocumentPageProps) {
  return (
    <Box className="mx-auto w-full max-w-2xl px-global-gutter py-14 sm:py-20">
      <LegalLanguageSelector />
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
  );
}
