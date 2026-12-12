import { employmentTypes, type EmploymentType } from "@working-cv/cv-document";
import { Select } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import type { ComponentProps } from "react";
import { formatEmploymentType } from "~/lib/employment-type";

export function EmploymentTypeSelect({
  disabled,
  onValueChange,
  value,
  ...trigger
}: Pick<ComponentProps<typeof Select.Trigger>, "aria-label" | "className" | "size"> & {
  readonly disabled?: boolean;
  readonly onValueChange: (value: EmploymentType) => void;
  readonly value: EmploymentType;
}) {
  return (
    <Select.Root
      disabled={disabled}
      onValueChange={(next) => {
        const employmentType = employmentTypes.find((type) => type === next);
        if (employmentType) onValueChange(employmentType);
      }}
      value={value}
    >
      <Select.Trigger {...trigger}>
        <Select.Value>{formatEmploymentType(value)}</Select.Value>
        <Select.Icon>
          <SelectorIcon size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {employmentTypes.map((employmentType) => (
                <Select.Item key={employmentType} value={employmentType}>
                  {formatEmploymentType(employmentType)}
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
