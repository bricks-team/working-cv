import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type { ComboboxRootProps } from "@base-ui/react/combobox";
import { type ComponentProps } from "react";
import { cn } from "../../cn";
import { useFieldContext } from "../../primitives/field-context";
import {
  controlFieldTextClassNames,
  controlHeightClassNames,
  controlPaddingClassNames,
  type ControlSize,
} from "../../recipes/control-size";
import {
  editableFormControlClassName,
  formControlSurfaceClassName,
} from "../../recipes/form-control";
import {
  anchoredFloatingSurfaceMotionClassName,
  floatingSurfaceBaseClassName,
} from "../../recipes/floating-surface";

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

type InputProps = Omit<ComponentProps<typeof BaseCombobox.Input>, "size"> & {
  size?: ControlSize;
  standalone?: boolean;
  stretch?: boolean;
};

function Input({
  className,
  size = "medium",
  standalone = false,
  stretch = false,
  ...props
}: InputProps) {
  const field = useFieldContext();
  return (
    <BaseCombobox.Input
      {...props}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid ? "true" : undefined)}
      className={cn(
        standalone && formControlSurfaceClassName,
        editableFormControlClassName,
        standalone && controlHeightClassNames[size],
        standalone && controlPaddingClassNames[size],
        controlFieldTextClassNames[size],
        stretch && "w-full",
        className,
      )}
    />
  );
}

function Popup({ className, ...props }: ComponentProps<typeof BaseCombobox.Popup>) {
  return (
    <BaseCombobox.Popup
      className={cn(
        floatingSurfaceBaseClassName,
        "z-dropdown rounded-overlay p-dimension-2 text-body-small font-normal shadow-elevation-overlay",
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
