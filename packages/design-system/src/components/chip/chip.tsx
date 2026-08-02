"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { Checkbox } from "@base-ui/react/checkbox";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";

export type ChipSize = "small" | "medium";

const chipClasses =
  "inline-flex cursor-pointer items-center rounded-pill border border-transparent font-medium text-foreground-neutral outline-[length:var(--focus-ring-width)] outline-offset-focus-ring-width outline-transparent transition-[background-color,outline-color] duration-fast ease-easing-standard motion-reduce:transition-none hover:bg-background-neutral-weak-hover active:bg-background-neutral-weak-pressed data-[pressed]:bg-background-neutral-weak-pressed focus-visible:outline-focus-ring-color disabled:pointer-events-none disabled:bg-background-disabled disabled:text-foreground-disabled disabled:opacity-50 data-[checked]:bg-background-neutral-inverted data-[checked]:text-foreground-neutral-inverted data-[checked]:hover:bg-background-neutral-inverted-pressed data-[checked]:data-[pressed]:bg-background-neutral-inverted-pressed";

const chipSizeClasses: Record<ChipSize, string> = {
  small: "h-dimension-8 gap-dimension-1 px-dimension-2 text-caption",
  medium: "h-dimension-9 gap-dimension-1-5 px-dimension-3 text-body-small",
};

interface SlotProps extends ComponentProps<"span"> {
  children: ReactNode;
}

type HiddenSlotProps = Omit<SlotProps, "aria-hidden">;

function Label({ className, ...props }: SlotProps) {
  return <span className={cn("min-w-0", className)} {...props} />;
}

function Prefix({ className, ...props }: HiddenSlotProps) {
  return <span {...props} aria-hidden="true" className={cn("inline-flex shrink-0", className)} />;
}

function Suffix({ className, ...props }: HiddenSlotProps) {
  return <span {...props} aria-hidden="true" className={cn("inline-flex shrink-0", className)} />;
}

type ChipToggleProps = ComponentProps<typeof Checkbox.Root> & { size?: ChipSize };

function ChipToggle({ className, size = "medium", ...props }: ChipToggleProps) {
  return <Checkbox.Root className={cn(chipClasses, chipSizeClasses[size], className)} {...props} />;
}

type ChipButtonProps = ComponentProps<typeof BaseButton> & { size?: ChipSize };

function ChipButton({ className, size = "medium", type = "button", ...props }: ChipButtonProps) {
  return (
    <BaseButton
      className={cn(chipClasses, chipSizeClasses[size], className)}
      type={type}
      {...props}
    />
  );
}

type ChipRadioRootProps = ComponentProps<typeof RadioGroup>;

function ChipRadioRoot({ className, ...props }: ChipRadioRootProps) {
  return (
    <RadioGroup className={cn("inline-flex flex-wrap gap-between-chips", className)} {...props} />
  );
}

type ChipRadioItemProps = ComponentProps<typeof Radio.Root> & { size?: ChipSize };

function ChipRadioItem({ className, size = "medium", ...props }: ChipRadioItemProps) {
  return (
    <Radio.Root
      className={cn(chipClasses, chipSizeClasses[size], className)}
      nativeButton
      // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- Radio.Root merges the compound label children into this rendered button.
      render={<button type="button" />}
      {...props}
    />
  );
}

export const Chip = {
  Button: ChipButton,
  Label,
  Prefix,
  RadioItem: ChipRadioItem,
  RadioRoot: ChipRadioRoot,
  Suffix,
  Toggle: ChipToggle,
};
