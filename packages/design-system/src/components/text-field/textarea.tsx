import { Field as BaseField } from "@base-ui/react/field";
import { forwardRef, type ComponentProps } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";
import { controlFieldTextClassNames } from "../../recipes/control-size";
import {
  editableFormControlClassName,
  formControlSurfaceClassName,
} from "../../recipes/form-control";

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
            formControlSurfaceClassName,
            editableFormControlClassName,
            "px-dimension-3-5 py-dimension-3",
            controlFieldTextClassNames[size],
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
