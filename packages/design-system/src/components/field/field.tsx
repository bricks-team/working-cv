import { Field as BaseField } from "@base-ui/react/field";
import { type ComponentProps } from "react";
import { cn } from "../../cn";
import { Flex, HStack, type HStackProps } from "../../layout";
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
        className={cn("flex w-full min-w-0 flex-col gap-dimension-2", className)}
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

function Header(props: HStackProps) {
  return <HStack align="center" gap="x2.5" justify="between" {...props} />;
}

function Label({ className, ...props }: ComponentProps<typeof BaseField.Label>) {
  return (
    <BaseField.Label
      className={cn("text-body-small font-medium text-foreground-neutral wrap-anywhere", className)}
      {...props}
    />
  );
}

function Footer(props: ComponentProps<"div">) {
  return <Flex align="start" gap="x2" {...props} />;
}

function Description({ className, ...props }: ComponentProps<typeof BaseField.Description>) {
  return (
    <BaseField.Description
      className={cn("text-caption font-normal text-foreground-muted wrap-anywhere", className)}
      {...props}
    />
  );
}

type ErrorMessageProps = Omit<ComponentProps<typeof BaseField.Error>, "role">;

function ErrorMessage({ className, ...props }: ErrorMessageProps) {
  const field = useFieldContext();
  return (
    <BaseField.Error
      className={cn("text-caption font-normal text-foreground-danger wrap-anywhere", className)}
      match={field?.invalid}
      {...props}
      role="alert"
    />
  );
}

export const Field = { Description, Error: ErrorMessage, Footer, Header, Label, Root };
