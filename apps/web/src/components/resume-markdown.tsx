import Markdown from "react-markdown";
import { cn } from "@working-cv/design-system";

const allowedElements = ["a", "em", "li", "ol", "p", "strong", "ul"];

interface ResumeMarkdownProps {
  readonly children: string;
  readonly className?: string;
}

export function ResumeMarkdown({ children, className }: ResumeMarkdownProps) {
  return (
    <div
      className={cn(
        "w-full break-words text-sm text-text-primary leading-relaxed [&_a]:underline [&_a]:decoration-text-secondary [&_a]:underline-offset-3 [&_em]:italic [&_li]:pl-dimension-1 [&_li+li]:mt-dimension-0-5 [&_ol]:my-dimension-1 [&_ol]:list-outside [&_ol]:list-decimal [&_ol]:pl-dimension-5 [&_p]:whitespace-pre-line [&_p+p]:mt-dimension-2 [&_strong]:font-semibold [&_ul]:my-dimension-1 [&_ul]:list-outside [&_ul]:list-disc [&_ul]:pl-dimension-5",
        className,
      )}
      data-resume-markdown=""
    >
      <Markdown
        allowedElements={allowedElements}
        components={{
          a: ({ children: linkChildren, href }) => (
            <a href={href} rel="noopener noreferrer" target="_blank">
              {linkChildren}
            </a>
          ),
        }}
        skipHtml
        unwrapDisallowed
      >
        {children}
      </Markdown>
    </div>
  );
}
