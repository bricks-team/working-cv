import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type { ComboboxRootProps } from "@base-ui/react/combobox";
import { type ComponentProps } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";
import { anchoredFloatingSurfaceMotionClassName } from "../../recipes/floating-surface";

function Root<Value, Multiple extends boolean | undefined = false>(
  props: ComboboxRootProps<Value, Multiple>,
) {
  const field = useFieldContext();
  return (
    <BaseCombobox.Root
      {...props}
      disabled={props.disabled ?? field?.disabled}
      form={props.form ?? field?.form}
      id={props.id ?? field?.controlId}
      name={props.name ?? field?.name}
      required={props.required ?? field?.required}
    />
  );
}

function Input(props: ComponentProps<typeof BaseCombobox.Input>) {
  const field = useFieldContext();
  return (
    <BaseCombobox.Input
      {...props}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid ? "true" : undefined)}
    />
  );
}

function Popup({ className, ...props }: ComponentProps<typeof BaseCombobox.Popup>) {
  return (
    <BaseCombobox.Popup
      className={cn(
        "z-dropdown rounded-overlay border border-stroke-neutral-weak bg-background-layer-elevated p-dimension-2 text-body-small font-normal text-foreground-neutral shadow-elevation-overlay outline-none",
        anchoredFloatingSurfaceMotionClassName,
        className,
      )}
      {...props}
    />
  );
}

export const Combobox = {
  Chip: BaseCombobox.Chip,
  ChipRemove: BaseCombobox.ChipRemove,
  Chips: BaseCombobox.Chips,
  Empty: BaseCombobox.Empty,
  Input,
  InputGroup: BaseCombobox.InputGroup,
  Item: BaseCombobox.Item,
  ItemIndicator: BaseCombobox.ItemIndicator,
  List: BaseCombobox.List,
  Popup,
  Portal: BaseCombobox.Portal,
  Positioner: BaseCombobox.Positioner,
  Root,
  Trigger: BaseCombobox.Trigger,
  Value: BaseCombobox.Value,
};
