import Markdown, { defaultUrlTransform } from "react-markdown";
import { cn } from "@working-cv/design-system";
import type { CSSProperties } from "react";
import { cvMarkdownTypography } from "~/lib/cv-markdown-typography";
import styles from "./resume-markdown.module.css";

const allowedElements = [
  "a",
  "code",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "li",
  "ol",
  "p",
  "pre",
  "strong",
  "ul",
];

const { body, heading } = cvMarkdownTypography;
const typography = {
  "--markdown-line-extra": `${(body.lineHeight - body.fontSize) / 16}rem`,
  "--markdown-paragraph-gap": `${body.paragraphGap / 16}rem`,
  "--markdown-heading-after": `${heading.after / 16}rem`,
  "--markdown-heading-line-height": heading.lineHeight,
  ...Object.fromEntries(
    heading.levels.flatMap(({ before, fontSize, fontWeight }, index) => [
      [`--markdown-h${index + 1}-before`, `${before / 16}rem`],
      [`--markdown-h${index + 1}-size`, `${fontSize / 16}rem`],
      [`--markdown-h${index + 1}-weight`, fontWeight],
    ]),
  ),
} as CSSProperties;

interface ResumeMarkdownProps {
  readonly children: string;
  readonly className?: string;
}

export function ResumeMarkdown({ children, className }: ResumeMarkdownProps) {
  return (
    <div
      className={cn(
        "w-full break-words text-sm text-text-primary [&_a]:underline [&_a]:decoration-text-secondary [&_a]:underline-offset-3 [&_em]:italic [&_li]:pl-dimension-1 [&_li+li]:mt-dimension-0-5 [&_ol]:my-dimension-1 [&_ol]:list-outside [&_ol]:list-decimal [&_ol]:pl-dimension-5 [&_p]:whitespace-pre-line [&_strong]:font-semibold [&_ul]:my-dimension-1 [&_ul]:list-outside [&_ul]:list-disc [&_ul]:pl-dimension-5",
        styles.root,
        className,
      )}
      data-resume-markdown=""
      style={typography}
    >
      <Markdown
        allowedElements={allowedElements}
        components={{
          a: ({ children: linkChildren, href }) =>
            href ? (
              <a href={href} rel="noopener noreferrer" target="_blank">
                {linkChildren}
              </a>
            ) : (
              linkChildren
            ),
        }}
        skipHtml
        unwrapDisallowed
        urlTransform={(url) =>
          /^tel:\+?(?:\d|\(\d+\))(?:[.-]?(?:\d|\(\d+\)))*(?:;ext=\d+)?$/i.test(url)
            ? url
            : defaultUrlTransform(url)
        }
      >
        {children}
      </Markdown>
    </div>
  );
}
