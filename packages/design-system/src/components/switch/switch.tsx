import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { forwardRef, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";

export type SwitchSize = "small" | "medium" | "large";

export interface SwitchProps extends Omit<
  ComponentProps<typeof BaseSwitch.Root>,
  "children" | "size"
> {
  label?: ReactNode;
  labelPosition?: "start" | "end";
  size?: SwitchSize;
}

const trackSizeClassNames: Record<SwitchSize, string> = {
  large: "h-8 w-13 p-[calc(var(--dimension-1)_-_var(--dimension-0-5)/2)]",
  medium: "h-6 w-9.5 p-0.5",
  small: "relative h-4 w-6.5 p-0.5 after:absolute after:-inset-1",
};

const thumbSizeClassNames: Record<SwitchSize, string> = {
  large: "size-6.5 data-[checked]:translate-x-5",
  medium: "size-5 data-[checked]:translate-x-3.5",
  small: "size-3 data-[checked]:translate-x-2.5",
};

const labelSizeClassNames: Record<SwitchSize, string> = {
  large: "text-body-small font-medium",
  medium: "text-label font-medium",
  small: "text-body-small font-medium",
};

const labelGapClassNames: Record<SwitchSize, string> = {
  large: "gap-dimension-2-5",
  medium: "gap-dimension-2",
  small: "gap-dimension-1-5",
};

export const Switch = forwardRef<HTMLElement, SwitchProps>(function Switch(
  {
    className,
    disabled,
    form,
    id,
    label,
    labelPosition = "end",
    name,
    required,
    size = "medium",
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const field = useFieldContext();
  const controlId = id ?? field?.controlId ?? generatedId;
  const text = label == null ? null : <span>{label}</span>;
  return (
    <label
      className={cn(
        "group inline-flex cursor-pointer items-center text-foreground-neutral has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-40",
        labelGapClassNames[size],
        labelSizeClassNames[size],
        className,
      )}
      htmlFor={controlId}
    >
      {labelPosition === "start" ? text : null}
      <BaseSwitch.Root
        ref={ref}
        disabled={disabled ?? field?.disabled}
        form={form ?? field?.form}
        id={controlId}
        name={name ?? field?.name}
        required={required ?? field?.required}
        className={cn(
          "inline-flex shrink-0 rounded-pill bg-background-switch-track outline-[length:var(--focus-ring-width)] outline-offset-[var(--focus-ring-width)] outline-transparent transition-[background-color,outline-color] duration-fast ease-easing-standard motion-reduce:transition-none hover:bg-background-switch-track-hover active:bg-background-switch-track-pressed data-[checked]:bg-background-brand data-[checked]:hover:bg-background-brand-hover data-[checked]:active:bg-background-brand-pressed focus-visible:outline-focus-ring-color",
          trackSizeClassNames[size],
        )}
        {...props}
      >
        <BaseSwitch.Thumb
          className={cn(
            "rounded-pill bg-foreground-static-white data-[checked]:bg-foreground-on-brand transition-transform duration-fast ease-easing-standard motion-reduce:transition-none",
            thumbSizeClassNames[size],
          )}
        />
      </BaseSwitch.Root>
      {labelPosition === "end" ? text : null}
    </label>
  );
});
