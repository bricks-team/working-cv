"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { type ComponentProps } from "react";
import { cn } from "../../cn";
import { FieldContextProvider, useFieldContext } from "../../primitives/field-context";

export interface FieldRootProps extends ComponentProps<typeof BaseField.Root> {
  controlId?: string;
  form?: string;
  required?: boolean;
}

function Root({
  children,
  className,
  controlId,
  disabled,
  form,
  invalid,
  name,
  required,
  ...props
}: FieldRootProps) {
  return (
    <FieldContextProvider
      disabled={disabled}
      form={form}
      id={controlId}
      invalid={invalid}
      name={name}
      required={required}
    >
      <BaseField.Root
        className={cn("flex w-full flex-col gap-dimension-2", className)}
        data-required={required ? "" : undefined}
        disabled={disabled}
        invalid={invalid}
        {...props}
      >
        {children}
      </BaseField.Root>
    </FieldContextProvider>
  );
}

function Header({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-dimension-2-5 px-dimension-0-5",
        className,
      )}
      {...props}
    />
  );
}

function Label({ className, ...props }: ComponentProps<typeof BaseField.Label>) {
  return (
    <BaseField.Label
      className={cn("text-body-small font-medium text-foreground-neutral", className)}
      {...props}
    />
  );
}

function Footer({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-start gap-dimension-2 px-dimension-0-5", className)}
      {...props}
    />
  );
}

function Description({ className, ...props }: ComponentProps<typeof BaseField.Description>) {
  return (
    <BaseField.Description
      className={cn("text-caption font-normal text-foreground-muted", className)}
      {...props}
    />
  );
}

type ErrorMessageProps = Omit<ComponentProps<typeof BaseField.Error>, "role">;

function ErrorMessage({ className, ...props }: ErrorMessageProps) {
  const field = useFieldContext();
  return (
    <BaseField.Error
      className={cn("text-caption font-normal text-foreground-danger", className)}
      match={field?.invalid}
      {...props}
      role="alert"
    />
  );
}

export const Field = { Description, Error: ErrorMessage, Footer, Header, Label, Root };
