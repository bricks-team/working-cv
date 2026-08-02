"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { forwardRef, useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";

type RadiomarkProps = Omit<ComponentProps<"span">, "aria-hidden">;

export function Radiomark({ className, ...props }: RadiomarkProps) {
  return (
    <span
      className={cn(
        "inline-flex size-dimension-5 shrink-0 items-center justify-center rounded-pill border border-stroke-control bg-background-layer outline-[length:var(--focus-ring-width)] outline-offset-focus-ring-width outline-transparent transition-[background-color,outline-color] duration-fast ease-easing-standard motion-reduce:transition-none after:size-dimension-2 after:rounded-pill group-hover:bg-background-transparent-hover group-active:bg-background-transparent-pressed group-has-[:focus-visible]:outline-focus-ring-color group-has-[[data-checked]]:border-border-brand group-has-[[data-checked]]:bg-background-brand group-has-[[data-checked]]:after:bg-foreground-on-brand group-has-[[data-checked]]:group-hover:bg-background-brand-hover group-has-[[data-checked]]:group-active:bg-background-brand-pressed group-has-[[data-disabled]]:border-stroke-neutral-muted group-has-[[data-disabled]]:bg-background-disabled group-has-[[data-disabled]]:after:bg-foreground-disabled",
        className,
      )}
      {...props}
      aria-hidden="true"
    />
  );
}

function Root({
  className,
  disabled,
  form,
  name,
  required,
  ...props
}: ComponentProps<typeof BaseRadioGroup>) {
  const field = useFieldContext();
  return (
    <BaseRadioGroup
      className={cn("flex flex-col gap-dimension-1", className)}
      disabled={disabled ?? field?.disabled}
      form={form ?? field?.form}
      name={name ?? field?.name}
      required={required ?? field?.required}
      {...props}
    />
  );
}

export interface RadioGroupItemProps extends Omit<ComponentProps<typeof Radio.Root>, "children"> {
  label?: ReactNode;
}

const Item = forwardRef<HTMLElement, RadioGroupItemProps>(function Item(
  { className, id, label, ...props },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  return (
    <label
      className={cn(
        "group inline-flex cursor-pointer items-center gap-dimension-2 text-label font-medium text-foreground-neutral has-[[data-disabled]]:cursor-not-allowed has-[[data-disabled]]:opacity-40",
        className,
      )}
      htmlFor={controlId}
    >
      <Radio.Root ref={ref} id={controlId} className="inline-flex shrink-0 outline-none" {...props}>
        <Radiomark />
      </Radio.Root>
      {label}
    </label>
  );
});

export const RadioGroup = { Item, Root };
