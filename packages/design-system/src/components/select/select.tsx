"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { CheckIcon } from "@working-cv/icon";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";
import {
  controlHeightClassNames,
  controlSelectPaddingClassNames,
  controlSelectTextClassNames,
  type ControlSize,
} from "../../recipes/control-size";

function Root(props: ComponentProps<typeof BaseSelect.Root>) {
  const field = useFieldContext();
  return (
    <BaseSelect.Root
      {...props}
      disabled={props.disabled ?? field?.disabled}
      form={props.form ?? field?.form}
      id={props.id ?? field?.controlId}
      name={props.name ?? field?.name}
      required={props.required ?? field?.required}
    />
  );
}

type TriggerProps = Omit<ComponentProps<typeof BaseSelect.Trigger>, "size"> & {
  prefix?: ReactNode;
  size?: ControlSize;
};

function Trigger({ className, id, prefix, size = "medium", ...props }: TriggerProps) {
  const field = useFieldContext();
  return (
    <BaseSelect.Trigger
      className={cn(
        "relative inline-flex items-center justify-between rounded-control border border-stroke-control bg-background-layer text-foreground-neutral font-normal outline-none transition-[border-color,background-color] duration-fast ease-easing-standard motion-reduce:transition-none hover:border-stroke-strong hover:bg-background-transparent-hover active:bg-background-transparent-pressed data-[pressed]:bg-background-transparent-pressed focus-visible:border-stroke-focus focus-visible:ring-1 focus-visible:ring-focus-ring-color disabled:cursor-not-allowed disabled:bg-background-disabled disabled:text-foreground-disabled disabled:hover:bg-background-disabled data-[invalid]:border-stroke-critical data-[invalid]:focus-visible:border-stroke-critical data-[invalid]:focus-visible:ring-stroke-critical",
        size === "medium" ? "h-dimension-10 px-dimension-3-5" : controlHeightClassNames[size],
        size === "medium" ? undefined : controlSelectPaddingClassNames[size],
        controlSelectTextClassNames[size],
        className,
      )}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid ? "true" : undefined)}
      id={id ?? field?.controlId}
      {...props}
    >
      {prefix ? (
        <span className="inline-flex shrink-0 [&>svg]:size-full" data-button-icon="">
          {prefix}
        </span>
      ) : null}
      {props.children}
    </BaseSelect.Trigger>
  );
}

function Popup({ className, ...props }: ComponentProps<typeof BaseSelect.Popup>) {
  return (
    <BaseSelect.Popup
      className={cn(
        "z-dropdown min-w-[var(--anchor-width)] max-h-[min(var(--available-height),30rem)] overflow-y-auto overscroll-contain rounded-overlay border border-stroke-neutral-weak bg-background-layer-elevated p-dimension-2 text-body-small font-normal text-foreground-neutral shadow-medium outline-none transition-[scale,opacity] duration-fast ease-easing-standard data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function Positioner({
  alignItemWithTrigger = false,
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof BaseSelect.Positioner>) {
  return (
    <BaseSelect.Positioner
      className={cn("z-dropdown", className)}
      {...props}
      alignItemWithTrigger={alignItemWithTrigger}
      sideOffset={sideOffset}
    />
  );
}

type ItemProps = ComponentProps<typeof BaseSelect.Item> & {
  prefix?: ReactNode;
  suffix?: ReactNode;
};

function Item({ children, className, prefix, suffix, ...props }: ItemProps) {
  return (
    <BaseSelect.Item
      className={cn(
        "flex min-h-control-height-medium cursor-default items-center gap-dimension-2 rounded-item px-dimension-3 py-dimension-2 text-body-small font-normal outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed data-[disabled]:text-foreground-disabled data-[disabled]:data-[highlighted]:bg-transparent motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemIndicator>
        <CheckIcon size={14} />
      </BaseSelect.ItemIndicator>
      {prefix ? (
        <span className="inline-flex shrink-0 text-foreground-neutral">{prefix}</span>
      ) : null}
      <BaseSelect.ItemText>{children}</BaseSelect.ItemText>
      {suffix ? (
        <span className="ml-auto inline-flex shrink-0 text-foreground-muted">{suffix}</span>
      ) : null}
    </BaseSelect.Item>
  );
}

function Group({ className, ...props }: ComponentProps<typeof BaseSelect.Group>) {
  return (
    <BaseSelect.Group
      className={cn(
        "py-dimension-1 first:pt-0 last:pb-0 [&+&]:mt-dimension-2 [&+&]:border-stroke-neutral-weak [&+&]:border-t [&+&]:pt-dimension-3",
        className,
      )}
      {...props}
    />
  );
}

function GroupLabel({ className, ...props }: ComponentProps<typeof BaseSelect.GroupLabel>) {
  return (
    <BaseSelect.GroupLabel
      className={cn(
        "px-dimension-3 pt-dimension-1 pb-dimension-2 text-caption font-medium text-foreground-muted",
        className,
      )}
      {...props}
    />
  );
}

export const Select = {
  Group,
  GroupLabel,
  Icon: BaseSelect.Icon,
  Item,
  List: BaseSelect.List,
  Portal: BaseSelect.Portal,
  Positioner,
  Popup,
  Root,
  Trigger,
  Value: BaseSelect.Value,
};
