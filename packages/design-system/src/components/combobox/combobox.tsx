"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type { ComboboxRootProps } from "@base-ui/react/combobox";
import { type ComponentProps } from "react";
import { useFieldContext } from "../../primitives/field-context";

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
  Popup: BaseCombobox.Popup,
  Portal: BaseCombobox.Portal,
  Positioner: BaseCombobox.Positioner,
  Root,
  Trigger: BaseCombobox.Trigger,
  Value: BaseCombobox.Value,
};
