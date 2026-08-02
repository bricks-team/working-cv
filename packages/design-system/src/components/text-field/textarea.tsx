"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { forwardRef, type ComponentProps } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";

export interface TextareaProps extends ComponentProps<"textarea"> {
  size?: "medium" | "large";
  stretch?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, disabled, form, id, name, required, size = "large", stretch = false, ...props },
  ref,
) {
  const field = useFieldContext();
  return (
    <BaseField.Control
      render={
        <textarea
          {...props}
          ref={ref}
          className={cn(
            "rounded-control border border-stroke-control bg-background-layer px-dimension-3-5 py-dimension-3 text-body font-normal leading-5 text-foreground-neutral outline-none transition-[border-color] duration-fast ease-easing-standard sm:text-body-small motion-reduce:transition-none placeholder:font-normal placeholder:text-foreground-placeholder hover:border-stroke-strong focus-visible:border-stroke-focus focus-visible:ring-1 focus-visible:ring-focus-ring-color disabled:cursor-not-allowed disabled:bg-background-disabled disabled:text-foreground-disabled read-only:bg-background-disabled data-[invalid]:border-stroke-critical data-[invalid]:focus-visible:border-stroke-critical data-[invalid]:focus-visible:ring-stroke-critical",
            size === "large" ? "min-h-[94px]" : "min-h-[82px]",
            stretch && "w-full",
            className,
          )}
        />
      }
      disabled={disabled ?? field?.disabled}
      form={form ?? field?.form}
      id={id ?? field?.controlId}
      name={name ?? field?.name}
      required={required ?? field?.required}
    />
  );
});
