import type { Locale } from "date-fns";
import { useEffect, useState, type ComponentProps, type ReactElement } from "react";
import { Button } from "../button";
import { Popover } from "../popover";
import styles from "./date-picker.module.css";

export interface PickerProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  ariaLabel?: string;
  defaultViewDate?: Date;
  disabled?: boolean;
  locale?: Locale;
  maxDate?: Date;
  minDate?: Date;
  nextLabel?: string;
  previousLabel?: string;
  trigger?: ReactElement;
}

export function PickerPopover({
  ariaLabel,
  children,
  disabled,
  open,
  setOpen,
  trigger,
}: {
  ariaLabel: string;
  children: ReactElement;
  disabled?: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  trigger?: ReactElement;
}) {
  return (
    <Popover.Root onOpenChange={disabled ? undefined : setOpen} open={open}>
      <Popover.Trigger
        disabled={disabled}
        render={
          trigger ?? (
            <Button size="small" variant="secondary">
              <Button.Label>{ariaLabel}</Button.Label>
            </Button>
          )
        }
      />
      <Popover.Content aria-label={ariaLabel} className={styles.content} sideOffset={4}>
        {children}
      </Popover.Content>
    </Popover.Root>
  );
}

export function usePickerOpen(disabled: boolean | undefined) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  return [open, setOpen] as const;
}
