import { forwardRef, type ComponentProps } from "react";
import { cn } from "../../cn";
import { shouldValidate } from "../../primitives/validation";

export type BadgeSize = "medium" | "large";
export type BadgeTone = "neutral" | "brand" | "informative" | "positive" | "warning" | "critical";
export type BadgeVariant = "weak" | "solid" | "outline";

type InteractionHandler = `on${string}`;
type PresentationalSpanProps = {
  [
    Key in keyof ComponentProps<"span"> as Key extends InteractionHandler ? never : Key
  ]: ComponentProps<"span">[Key];
};

export interface BadgeProps extends Omit<PresentationalSpanProps, "role" | "tabIndex"> {
  size?: BadgeSize;
  tone?: BadgeTone;
  variant?: BadgeVariant;
}

const sizes: Record<BadgeSize, string> = {
  medium: "h-dimension-6 max-w-full rounded-control-small px-dimension-2 text-caption leading-4",
  large:
    "h-dimension-7 max-w-full rounded-control-small px-dimension-2-5 text-body-small leading-5",
};

const variants: Record<BadgeVariant, Record<BadgeTone, string>> = {
  weak: {
    neutral: "bg-background-neutral-weak text-foreground-muted",
    brand: "bg-background-brand-subtle text-foreground-brand",
    informative: "bg-background-info-subtle text-foreground-info",
    positive: "bg-background-success-subtle text-foreground-success",
    warning: "bg-background-warning-subtle text-foreground-warning",
    critical: "bg-background-critical-subtle text-foreground-critical",
  },
  solid: {
    neutral: "bg-background-neutral-inverted text-foreground-neutral-inverted",
    brand: "bg-background-brand text-foreground-on-brand",
    informative: "bg-background-info text-foreground-on-info",
    positive: "bg-background-success text-foreground-on-success",
    warning: "bg-background-warning text-foreground-on-warning",
    critical: "bg-background-critical text-foreground-on-critical",
  },
  outline: {
    neutral: "text-foreground-muted shadow-[inset_0_0_0_1px_var(--stroke-neutral-muted)]",
    brand: "text-foreground-brand shadow-[inset_0_0_0_1px_var(--stroke-brand)]",
    informative: "text-foreground-info shadow-[inset_0_0_0_1px_var(--stroke-info)]",
    positive: "text-foreground-success shadow-[inset_0_0_0_1px_var(--stroke-success)]",
    warning: "text-foreground-warning shadow-[inset_0_0_0_1px_var(--stroke-warning)]",
    critical: "text-foreground-critical shadow-[inset_0_0_0_1px_var(--stroke-critical)]",
  },
};

export interface BadgeStyleOptions {
  size?: BadgeSize;
  tone?: BadgeTone;
  variant?: BadgeVariant;
}

export function badgeClassNames({
  size = "medium",
  tone = "neutral",
  variant = "weak",
}: BadgeStyleOptions = {}) {
  return cn(
    "inline-flex min-w-0 box-border items-center text-start antialiased",
    sizes[size],
    variant === "weak" ? "font-medium" : "font-semibold",
    variants[variant][tone],
  );
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { children, className, size = "medium", tone = "neutral", variant = "weak", ...props },
  ref,
) {
  const unsafeProps = props as ComponentProps<"span">;
  const interactivePropNames = Object.keys(unsafeProps).filter(
    (name) => name === "role" || name === "tabIndex" || /^on[A-Z]/.test(name),
  );

  if (shouldValidate() && interactivePropNames.length > 0) {
    throw new Error(
      `Badge is non-interactive and does not accept: ${interactivePropNames.join(", ")}.`,
    );
  }

  const presentationalProps = Object.fromEntries(
    Object.entries(unsafeProps).filter(([name]) => !interactivePropNames.includes(name)),
  ) as PresentationalSpanProps;

  return (
    <span
      {...presentationalProps}
      className={cn(badgeClassNames({ size, tone, variant }), className)}
      ref={ref}
    >
      <span className="truncate">{children}</span>
    </span>
  );
});
