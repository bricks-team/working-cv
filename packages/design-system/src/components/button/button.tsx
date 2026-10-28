import { Button as BaseButton } from "@base-ui/react/button";
import {
  Children,
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "../../cn";
import { shouldValidate } from "../../primitives/validation";
import { controlGapClassNames } from "../../recipes/control-size";
import { Spinner, type SpinnerSize } from "../spinner";
import {
  buttonRecipe,
  iconSizeClassNameByControlSize,
  type ButtonShape,
  type ButtonVariant,
  type ControlSize,
} from "../../recipes/button";

export type { ButtonShape, ButtonVariant, ControlSize } from "../../recipes/button";

export type ButtonWeight = "regular" | "medium" | "semibold" | "bold";
export type ButtonSpinnerVariant = "current" | "inverse";

type BaseButtonProps = ComponentProps<typeof BaseButton>;

export interface ButtonProps extends Omit<BaseButtonProps, "className" | "prefix"> {
  className?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  loading?: boolean;
  size?: ControlSize;
  shape?: ButtonShape;
  spinnerVariant?: ButtonSpinnerVariant;
  static?: boolean;
  svgOnly?: boolean;
  variant?: ButtonVariant;
  weight?: ButtonWeight;
}

interface SlotProps extends ComponentProps<"span"> {
  children: ReactNode;
}

type LinkRenderElement = ReactElement<{ children?: ReactNode; className?: string }>;

export interface ButtonLinkProps {
  children: ReactNode;
  className?: string;
  prefix?: ReactNode;
  render: LinkRenderElement;
  shape?: ButtonShape;
  size?: ControlSize;
  static?: boolean;
  suffix?: ReactNode;
  variant?: ButtonVariant;
  weight?: ButtonWeight;
}

type HiddenSlotProps = Omit<SlotProps, "aria-hidden">;

const loadingSpinnerSizeByControlSize: Record<ControlSize, SpinnerSize> = {
  xsmall: "small",
  small: "small",
  medium: "small",
  large: "medium",
  xlarge: "medium",
  xxlarge: "medium",
};

const buttonWeightClassNames: Record<ButtonWeight, string> = {
  regular: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

function Label({ className, ...props }: SlotProps) {
  return <span className={cn("min-w-0", className)} {...props} />;
}

function Prefix({ className, ...props }: HiddenSlotProps) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn("inline-flex shrink-0 [&>svg]:size-full", className)}
      data-button-icon=""
    />
  );
}

function Suffix({ className, ...props }: HiddenSlotProps) {
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn("inline-flex shrink-0 [&>svg]:size-full", className)}
      data-button-icon=""
    />
  );
}

const interactiveElements = new Set(["a", "button", "input", "select", "textarea"]);

function hasInteractiveDescendant(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      return false;
    }

    if (typeof child.type === "string" && interactiveElements.has(child.type)) {
      return true;
    }

    return hasInteractiveDescendant(child.props.children);
  });
}

function ButtonRoot({
  children,
  className,
  loading = false,
  nativeButton,
  prefix,
  render,
  size = "medium",
  shape = "square",
  spinnerVariant = "current",
  static: staticPress = false,
  suffix,
  svgOnly = false,
  variant = "primary",
  weight = "medium",
  ...props
}: ButtonProps) {
  if (shouldValidate() && hasInteractiveDescendant(children)) {
    throw new Error("Button cannot contain an interactive descendant.");
  }

  if (shouldValidate() && svgOnly && !props["aria-label"] && !props["aria-labelledby"]) {
    throw new Error(
      "A svgOnly Button requires an accessible name via aria-label or aria-labelledby.",
    );
  }

  const rendersNativeButton = nativeButton ?? (!isValidElement(render) || render.type === "button");
  const isControl = variant === "control";

  return (
    <BaseButton
      {...props}
      aria-busy={loading || undefined}
      className={buttonRecipe({
        className: cn(buttonWeightClassNames[weight], className),
        iconOnly: svgOnly,
        shape,
        size,
        static: staticPress,
        variant,
      })}
      data-loading={loading ? "" : undefined}
      disabled={loading || props.disabled}
      nativeButton={rendersNativeButton}
      render={render}
    >
      <span
        className={cn(
          "inline-flex items-center",
          controlGapClassNames[size],
          isControl && "w-full",
          loading && "opacity-0",
        )}
      >
        {prefix ? <Prefix>{prefix}</Prefix> : null}
        <span className={cn("min-w-0", isControl && "flex-1 text-left")}>{children}</span>
        {suffix ? (
          <Suffix className={isControl ? "absolute right-dimension-3" : undefined}>{suffix}</Suffix>
        ) : null}
      </span>
      {loading ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-flex items-center justify-center"
          data-loading-indicator=""
        >
          <Spinner
            aria-hidden="true"
            label=""
            size={loadingSpinnerSizeByControlSize[size]}
            variant={spinnerVariant === "inverse" ? "white" : "current"}
          />
        </span>
      ) : null}
    </BaseButton>
  );
}

function LinkRoot({
  children,
  className,
  prefix,
  render,
  shape = "square",
  size = "medium",
  static: staticPress = false,
  suffix,
  variant = "primary",
  weight = "medium",
}: ButtonLinkProps) {
  return cloneElement(render, {
    children: (
      <span className={cn("inline-flex items-center", controlGapClassNames[size])}>
        {prefix ? <Prefix>{prefix}</Prefix> : null}
        <span className="min-w-0">{children}</span>
        {suffix ? <Suffix>{suffix}</Suffix> : null}
      </span>
    ),
    className: buttonRecipe({
      className: cn(buttonWeightClassNames[weight], render.props.className, className),
      shape,
      size,
      static: staticPress,
      variant,
    }),
  });
}

export interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "loading" | "prefix" | "suffix"
> {
  icon: ReactElement;
}

export function IconButton({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  icon,
  size = "medium",
  shape = "square",
  static: staticPress = false,
  variant = "ghost",
  weight = "medium",
  ...props
}: IconButtonProps) {
  if (shouldValidate() && !ariaLabel && !ariaLabelledBy) {
    throw new Error("IconButton requires an accessible name via aria-label or aria-labelledby.");
  }

  return (
    <BaseButton
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={buttonRecipe({
        className: cn(buttonWeightClassNames[weight], className),
        iconOnly: true,
        shape,
        size,
        static: staticPress,
        variant,
      })}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex aspect-square items-center justify-center [&>svg]:size-full",
          iconSizeClassNameByControlSize[size],
        )}
      >
        {icon}
      </span>
    </BaseButton>
  );
}

export const Button = Object.assign(ButtonRoot, { Label, Link: LinkRoot, Prefix, Suffix });
