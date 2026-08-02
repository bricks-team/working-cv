import type { ComponentProps } from "react";
import { cn } from "../../cn";
import { shouldValidate } from "../../primitives/validation";

export type BadgeVariant = "neutral" | "brand" | "critical" | "outline";
export type BadgeSize = "small" | "medium";

type InteractionHandler = `on${string}`;
type PresentationalSpanProps = {
  [Key in keyof ComponentProps<"span"> as Key extends InteractionHandler
    ? never
    : Key]: ComponentProps<"span">[Key];
};

export interface BadgeProps extends Omit<PresentationalSpanProps, "role" | "tabIndex"> {
  size?: BadgeSize;
  variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-background-neutral text-foreground-neutral",
  brand: "bg-background-brand text-foreground-on-brand",
  critical: "bg-background-critical text-foreground-on-critical",
  outline: "border border-stroke-strong bg-background-layer text-foreground-neutral",
};

const sizes: Record<BadgeSize, string> = {
  small: "min-h-dimension-5 rounded-control-small px-dimension-1-5 py-0 text-caption",
  medium: "min-h-dimension-6 rounded-control px-dimension-2 py-dimension-0-5 text-caption",
};

export function Badge({ className, size = "medium", variant = "neutral", ...props }: BadgeProps) {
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
      className={cn(
        "inline-flex items-center font-medium",
        sizes[size],
        variants[variant],
        className,
      )}
    />
  );
}
