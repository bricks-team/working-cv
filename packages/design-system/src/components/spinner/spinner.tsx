import { forwardRef, type ComponentProps, type CSSProperties } from "react";
import { cn } from "../../cn";
import { Box } from "../../layout";
import { getSpinnerGeometry, type SpinnerSize } from "./spinner-geometry";
import styles from "./spinner.module.css";

export type SpinnerVariant =
  | "current"
  | "primary"
  | "secondary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "white";
export type { SpinnerSize } from "./spinner-geometry";

export interface SpinnerProps extends Omit<ComponentProps<"output">, "size"> {
  label?: string;
  size?: SpinnerSize;
  variant?: SpinnerVariant;
}

const DECORATIVE_PHASE_SPAN = 0.75;

const variantClassNames: Record<SpinnerVariant, string> = {
  current: "text-current",
  primary: "text-foreground-brand",
  secondary: "text-foreground-muted",
  success: "text-foreground-success",
  error: "text-foreground-critical",
  warning: "text-foreground-warning",
  info: "text-foreground-info",
  white: "text-foreground-static-white",
};

export const Spinner = forwardRef<HTMLOutputElement, SpinnerProps>(function Spinner(
  {
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    className,
    label = "Loading",
    size = "medium",
    style: customStyle,
    variant = "primary",
    ...props
  },
  ref,
) {
  const { blades, bladeRadius, output } = getSpinnerGeometry(size);
  const step = 360 / blades;
  const bladeStyles = Array.from({ length: blades }, (_, index) => {
    const angle = index * step;
    const delayFactor = -((blades - 1 - index) * (DECORATIVE_PHASE_SPAN / blades));

    return {
      angle,
      delay: `${delayFactor}s`,
    };
  });

  return (
    <output
      {...props}
      aria-atomic="true"
      aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? label)}
      aria-labelledby={ariaLabelledBy}
      aria-live="polite"
      className={cn(styles.spinner, variantClassNames[variant], className)}
      data-spinner-size={size}
      ref={ref}
      style={{ height: `${output}px`, width: `${output}px`, ...customStyle }}
    >
      {bladeStyles.map(({ angle, delay }) => (
        <Box
          aria-hidden="true"
          className={styles.blade}
          key={`blade-${angle}`}
          style={
            {
              animationDelay: delay,
              borderRadius: `${bladeRadius}px`,
              transform: `rotate(${angle}deg)`,
            } as CSSProperties
          }
        />
      ))}
    </output>
  );
});
