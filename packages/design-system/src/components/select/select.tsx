import { Select as BaseSelect } from "@base-ui/react/select";
import { CheckIcon } from "@working-cv/icon";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import {
  anchoredFloatingSurfaceMotionClassName,
  floatingSurfaceBaseClassName,
} from "../../recipes/floating-surface";
import { useFieldContext } from "../../primitives/field-context";
import {
  controlFieldTextClassNames,
  controlHeightClassNames,
  controlPaddingClassNames,
  type ControlSize,
} from "../../recipes/control-size";
import {
  formControlSurfaceClassName,
  formControlTriggerClassName,
} from "../../recipes/form-control";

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
  const styled = props.render === undefined;
  return (
    <BaseSelect.Trigger
      className={cn(
        styled && [
          formControlSurfaceClassName,
          formControlTriggerClassName,
          "relative inline-flex min-w-0 items-center gap-dimension-1 [&>span:not([aria-hidden])]:truncate",
          controlHeightClassNames[size],
          controlPaddingClassNames[size],
          controlFieldTextClassNames[size],
        ],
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
        floatingSurfaceBaseClassName,
        "z-dropdown min-w-[var(--anchor-width)] max-h-[min(var(--available-height),30rem)] overflow-y-auto overscroll-contain rounded-overlay scroll-py-dimension-2 p-dimension-2 font-normal shadow-elevation-overlay",
        controlFieldTextClassNames.medium,
        anchoredFloatingSurfaceMotionClassName,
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
        "flex min-h-control-height-medium cursor-default items-center gap-dimension-2 rounded-item px-dimension-3 py-dimension-2 font-normal outline-none transition-colors duration-fast ease-easing-standard data-[highlighted]:bg-background-transparent-pressed data-[disabled]:text-foreground-disabled data-[disabled]:data-[highlighted]:bg-transparent motion-reduce:transition-none",
        controlFieldTextClassNames.medium,
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemIndicator
        keepMounted
        className="invisible inline-flex size-component-icon-small shrink-0 items-center justify-center data-[selected]:visible"
      >
        <CheckIcon size={14} />
      </BaseSelect.ItemIndicator>
      {prefix ? (
        <span className="inline-flex shrink-0 text-foreground-neutral">{prefix}</span>
      ) : null}
      <BaseSelect.ItemText className="min-w-0 wrap-anywhere">{children}</BaseSelect.ItemText>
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

function Icon({ className, ...props }: ComponentProps<typeof BaseSelect.Icon>) {
  return (
    <BaseSelect.Icon
      className={cn("pointer-events-none ml-auto inline-flex shrink-0 items-center", className)}
      {...props}
    />
  );
}

export const Select = {
  Group,
  GroupLabel,
  Icon,
  Item,
  List: BaseSelect.List,
  Portal: BaseSelect.Portal,
  Positioner,
  Popup,
  Root,
  Trigger,
  Value: BaseSelect.Value,
};
