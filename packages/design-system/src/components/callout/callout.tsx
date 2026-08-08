import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../cn";
import { Box, Flex } from "../../layout";

export type CalloutTone = "critical" | "info" | "informative" | "neutral" | "warning";

export interface CalloutProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  children?: ReactNode;
  description?: ReactNode;
  link?: ReactNode;
  prefixIcon?: ReactNode;
  suffixIcon?: ReactNode;
  title?: ReactNode;
  tone?: CalloutTone;
}

const toneClassNames: Record<CalloutTone, string> = {
  critical: "bg-background-critical-subtle text-foreground-critical-contrast",
  info: "bg-background-info-subtle text-foreground-info-contrast",
  informative: "bg-background-info-subtle text-foreground-info-contrast",
  neutral: "bg-background-neutral-weak text-foreground-neutral",
  warning: "bg-background-warning-subtle text-foreground-warning-contrast",
};

export function Callout({
  children,
  className,
  description,
  link,
  prefixIcon,
  role,
  suffixIcon,
  title,
  tone = "neutral",
  ...props
}: CalloutProps) {
  const hasTitle = title != null;
  const hasDescription = description != null;
  const hasLink = link != null;
  const hasPrefixIcon = prefixIcon != null;
  const hasSuffixIcon = suffixIcon != null;
  const hasStructuredContent =
    hasTitle || hasDescription || hasLink || hasPrefixIcon || hasSuffixIcon;
  const message = hasDescription || !hasStructuredContent ? (description ?? children) : undefined;

  return (
    <Flex
      {...props}
      align="start"
      className={cn(
        "min-h-dimension-12 rounded-container border-0 px-dimension-3-5 py-dimension-3-5 text-body-small",
        toneClassNames[tone],
        className,
      )}
      data-tone={tone}
      gap="x3"
      role={tone === "critical" ? "alert" : role}
    >
      {hasPrefixIcon ? (
        <span
          aria-hidden="true"
          className="mt-dimension-0-5 inline-flex size-component-icon-medium shrink-0 items-center justify-center [&>svg]:size-full"
          data-callout-prefix=""
        >
          {prefixIcon}
        </span>
      ) : null}
      {hasStructuredContent ? (
        <Box className="min-w-0 flex-1" data-callout-content="">
          {hasTitle ? (
            <p className="font-semibold" data-callout-title="">
              {title}
            </p>
          ) : null}
          {message != null ? (
            <p className={hasTitle ? "mt-dimension-1" : undefined} data-callout-description="">
              {message}
            </p>
          ) : null}
          {hasLink ? (
            <Box
              className={
                hasTitle || message != null
                  ? "mt-dimension-2 font-medium underline underline-offset-2"
                  : "font-medium underline underline-offset-2"
              }
              data-callout-link=""
            >
              {link}
            </Box>
          ) : null}
        </Box>
      ) : (
        children
      )}
      {hasSuffixIcon ? (
        <span
          aria-hidden="true"
          className="mt-dimension-0-5 inline-flex size-component-icon-medium shrink-0 items-center justify-center [&>svg]:size-full"
          data-callout-suffix=""
        >
          {suffixIcon}
        </span>
      ) : null}
    </Flex>
  );
}
