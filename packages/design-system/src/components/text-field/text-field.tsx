"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { forwardRef, useId, type ComponentProps } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";
import {
  controlHeightClassNames,
  controlInputTextClassNames,
  controlPaddingClassNames,
  type ControlSize,
} from "../../recipes/control-size";
import {
  editableFormControlClassName,
  formControlSurfaceClassName,
} from "../../recipes/form-control";

export interface TextFieldProps extends Omit<ComponentProps<typeof BaseField.Control>, "size"> {
  size?: ControlSize;
  standalone?: boolean;
  stretch?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    className,
    disabled,
    form,
    id,
    name,
    required,
    size = "medium",
    standalone = false,
    stretch = false,
    ...props
  },
  ref,
) {
  const field = useFieldContext();
  const standaloneId = useId();
  const controlClassName = cn(
    formControlSurfaceClassName,
    editableFormControlClassName,
    controlHeightClassNames[size],
    controlPaddingClassNames[size],
    controlInputTextClassNames[size],
    stretch && "w-full",
    className,
  );

  if (standalone) {
    const { render: _render, style, ...inputProps } = props;
    return (
      <input
        ref={ref}
        aria-invalid={props["aria-invalid"] ?? (field?.invalid ? "true" : undefined)}
        disabled={disabled ?? field?.disabled}
        form={form ?? field?.form}
        id={id ?? standaloneId}
        name={name ?? field?.name}
        required={required ?? field?.required}
        className={controlClassName}
        {...(inputProps as ComponentProps<"input">)}
        style={typeof style === "function" ? undefined : style}
      />
    );
  }

  return (
    <BaseField.Control
      ref={ref}
      disabled={disabled ?? field?.disabled}
      form={form ?? field?.form}
      id={id ?? field?.controlId}
      name={name ?? field?.name}
      required={required ?? field?.required}
      className={controlClassName}
      {...props}
    />
  );
});
