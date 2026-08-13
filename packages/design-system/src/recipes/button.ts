import { cn } from "../cn";
import {
  controlFieldTextClassNames,
  controlHeightClassNames,
  controlIconClassNames,
  controlIconSizeClassNames,
  controlSelectPaddingClassNames,
  controlTextClassNames,
  controlWidthClassNames,
  type ControlSize,
} from "./control-size";
import { formControlSurfaceClassName, formControlTriggerClassName } from "./form-control";

export type { ControlSize } from "./control-size";
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "critical" | "control";
export type ButtonShape = "square" | "circle" | "rounded";

const base =
  "relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap border border-transparent scale-100 font-bold outline-[length:var(--focus-ring-width)] outline-offset-focus-ring-width outline-transparent transition-[background-color,scale,outline-color] duration-fast motion-reduce:transition-none focus-visible:outline-focus-ring-color disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-background-disabled disabled:text-foreground-disabled";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-background-brand text-foreground-on-brand hover:bg-background-brand-hover active:bg-background-brand-pressed data-[pressed]:bg-background-brand-pressed data-[loading]:bg-background-brand-pressed",
  secondary:
    "bg-background-neutral-weak text-foreground-neutral hover:bg-background-neutral-weak-hover active:bg-background-neutral-weak-pressed data-[pressed]:bg-background-neutral-weak-pressed data-[loading]:bg-background-neutral-weak-pressed",
  outline:
    "border-stroke-neutral-muted bg-transparent text-foreground-neutral hover:bg-background-transparent-hover active:bg-background-transparent-pressed data-[pressed]:bg-background-transparent-pressed data-[loading]:bg-transparent disabled:border-stroke-neutral-muted disabled:bg-transparent",
  ghost:
    "bg-transparent text-foreground-neutral hover:bg-background-transparent-hover active:bg-background-transparent-pressed data-[pressed]:bg-background-transparent-pressed data-[loading]:bg-background-transparent-pressed disabled:bg-transparent",
  critical:
    "bg-background-critical text-foreground-on-critical hover:bg-background-critical-hover active:bg-background-critical-pressed data-[pressed]:bg-background-critical-pressed data-[loading]:bg-background-critical-pressed",
  control: `${formControlSurfaceClassName} ${formControlTriggerClassName} justify-start`,
};

const radiusClassNames: Record<ControlSize, string> = {
  xsmall: "rounded-control-small",
  small: "rounded-control-small",
  medium: "rounded-control",
  large: "rounded-control",
  xlarge: "rounded-control",
  xxlarge: "rounded-control",
};

const buttonPaddingClassNames: Record<ControlSize, string> = {
  xsmall: "px-dimension-2",
  small: "px-dimension-2-5",
  medium: "px-dimension-3",
  large: "px-dimension-3-5",
  xlarge: "px-dimension-4",
  xxlarge: "px-dimension-5",
};

const pressedScaleClassNames: Record<ControlSize, string> = {
  xsmall: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
  small: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
  medium: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
  large: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
  xlarge: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
  xxlarge: "active:scale-[0.96] data-[pressed]:scale-[0.96]",
};

export interface ButtonRecipeOptions {
  shape?: ButtonShape;
  className?: string;
  iconOnly?: boolean;
  size?: ControlSize;
  variant?: ButtonVariant;
}

export function buttonRecipe({
  className,
  iconOnly = false,
  shape = "square",
  size = "medium",
  variant = "primary",
}: ButtonRecipeOptions = {}) {
  const isControl = variant === "control";
  return cn(
    base,
    isControl ? "justify-start" : "justify-center",
    controlHeightClassNames[size],
    isControl ? controlSelectPaddingClassNames[size] : buttonPaddingClassNames[size],
    isControl ? controlFieldTextClassNames[size] : controlTextClassNames[size],
    controlIconClassNames[size],
    radiusClassNames[size],
    shape === "circle" && "rounded-pill",
    shape === "rounded" && "rounded-pill",
    pressedScaleClassNames[size],
    variants[variant],
    iconOnly && ["aspect-square px-0", controlWidthClassNames[size]],
    className,
  );
}

export const iconSizeClassNameByControlSize = controlIconSizeClassNames;
