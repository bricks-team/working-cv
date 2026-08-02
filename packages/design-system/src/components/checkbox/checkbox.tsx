"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckIcon, MinusIcon } from "@working-cv/icon";
import { forwardRef, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";

type CheckmarkProps = Omit<ComponentProps<"span">, "aria-hidden">;

export function Checkmark({ className, ...props }: CheckmarkProps) {
  return (
    <span
      className={cn(
        "inline-flex size-dimension-5 shrink-0 items-center justify-center rounded-control-small border border-stroke-control bg-background-layer text-foreground-on-brand outline-[length:var(--focus-ring-width)] outline-offset-focus-ring-width outline-transparent transition-[background-color,outline-color] duration-fast ease-easing-standard motion-reduce:transition-none group-hover:bg-background-transparent-hover group-active:bg-background-transparent-pressed group-has-[:focus-visible]:outline-focus-ring-color group-has-[[data-checked]]:border-border-brand group-has-[[data-checked]]:bg-background-brand group-has-[[data-checked]]:group-hover:bg-background-brand-hover group-has-[[data-checked]]:group-active:bg-background-brand-pressed group-has-[[data-indeterminate]]:border-border-brand group-has-[[data-indeterminate]]:bg-background-brand group-has-[[data-indeterminate]]:group-hover:bg-background-brand-hover group-has-[[data-indeterminate]]:group-active:bg-background-brand-pressed group-has-[[data-disabled]]:border-stroke-neutral-muted group-has-[[data-disabled]]:bg-background-disabled group-has-[[data-disabled]]:text-foreground-disabled",
        className,
      )}
      {...props}
      aria-hidden="true"
    />
  );
}

export interface CheckboxProps extends Omit<ComponentProps<typeof BaseCheckbox.Root>, "children"> {
  label?: ReactNode;
}

export const Checkbox = forwardRef<HTMLElement, CheckboxProps>(function Checkbox(
  { className, disabled, form, id, indeterminate, label, name, required, ...props },
  ref,
) {
  const generatedId = useId();
  const field = useFieldContext();
  const controlId = id ?? field?.controlId ?? generatedId;
  return (
    <label
      className={cn(
        "group inline-flex cursor-pointer items-center gap-dimension-2 text-label font-medium text-foreground-neutral has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-40",
        className,
      )}
      htmlFor={controlId}
    >
      <BaseCheckbox.Root
        ref={ref}
        disabled={disabled ?? field?.disabled}
        form={form ?? field?.form}
        id={controlId}
        indeterminate={indeterminate}
        name={name ?? field?.name}
        required={required ?? field?.required}
        className="inline-flex shrink-0 outline-none"
        {...props}
      >
        <BaseCheckbox.Indicator
          keepMounted
          render={(indicatorProps, state) => (
            <Checkmark {...indicatorProps}>
              {state.indeterminate ? (
                <MinusIcon size={12} />
              ) : state.checked ? (
                <CheckIcon size={12} />
              ) : null}
            </Checkmark>
          )}
        />
      </BaseCheckbox.Root>
      {label}
    </label>
  );
});
