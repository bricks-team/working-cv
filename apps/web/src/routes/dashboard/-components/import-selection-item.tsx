import { Checkbox, cn, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";

export function DialogSelectionGroup({
  children,
  disabled,
  title,
}: {
  readonly children: ReactNode;
  readonly disabled?: boolean;
  readonly title: string;
}) {
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-dimension-1 text-label font-semibold text-foreground-neutral">
        {title}
      </legend>
      <VStack gap="x1">{children}</VStack>
    </fieldset>
  );
}

export function DialogSelectionItem({
  checked,
  description,
  disabled,
  label,
  onCheckedChange,
}: {
  readonly checked: boolean;
  readonly description?: string | null;
  readonly disabled?: boolean;
  readonly label: string;
  readonly onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox
      checked={checked}
      className={cn(
        "min-h-dimension-11 w-full items-start rounded-container px-dimension-2 hover:bg-background-transparent-hover",
        description ? "py-dimension-2" : "py-dimension-3",
      )}
      disabled={disabled}
      label={
        <span className="min-w-0 wrap-anywhere">
          <span className="block leading-5 text-pretty break-keep">{label}</span>
          {description ? (
            <span className="mt-dimension-0-5 line-clamp-2 text-body-small font-normal text-foreground-muted">
              {description}
            </span>
          ) : null}
        </span>
      }
      onCheckedChange={onCheckedChange}
    />
  );
}
