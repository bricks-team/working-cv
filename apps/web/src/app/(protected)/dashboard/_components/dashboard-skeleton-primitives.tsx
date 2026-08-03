import { Box, Field, HStack, Skeleton } from "@working-cv/design-system";
import type { ReactNode } from "react";

/** Body-small text line box: font-size × normal line-height (unitless token is not a valid CSS length alone). */
const labelLineClassName = "h-[calc(var(--font-size-body-small)*var(--line-height-normal))]";
const captionLineClassName = "h-[calc(var(--font-size-caption)*var(--line-height-normal))]";

export function FieldControlSkeleton({
  controlClassName = "h-control-height-large w-full rounded-control",
  labelWidth = "4.5rem",
}: {
  readonly controlClassName?: string;
  readonly labelWidth?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} rounded-none`} style={{ width: labelWidth }} />
      <Skeleton className={controlClassName} />
    </Field.Root>
  );
}

export function TextareaFieldSkeleton({ labelWidth = "4.5rem" }: { readonly labelWidth?: string }) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} rounded-none`} style={{ width: labelWidth }} />
      <Skeleton className="min-h-[94px] w-full rounded-control" />
    </Field.Root>
  );
}

export function TagPickerFieldSkeleton({
  labelWidth = "4.5rem",
}: {
  readonly labelWidth?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} rounded-none`} style={{ width: labelWidth }} />
      <div className="flex flex-col gap-dimension-2">
        <div className="flex flex-wrap gap-between-chips" />
        <div className="flex flex-wrap items-center gap-dimension-2">
          <Skeleton className="h-control-height-large min-w-40 w-40 rounded-control" />
          <Skeleton className="h-control-height-large min-w-0 flex-1 rounded-control" />
          <Skeleton className="h-control-height-small w-control-height-small shrink-0 rounded-control" />
        </div>
      </div>
    </Field.Root>
  );
}

export function UsernameFieldSkeleton() {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} w-[4.5rem] rounded-none`} />
      <div className="flex gap-2">
        <Skeleton className="h-control-height-large min-w-0 flex-1 rounded-control" />
        <Skeleton className="h-control-height-medium w-28 shrink-0 rounded-control" />
      </div>
      <Field.Footer>
        <Skeleton className={`${captionLineClassName} w-56 max-w-full rounded-none`} />
      </Field.Footer>
    </Field.Root>
  );
}

export function PanelFooterSkeleton({ buttonWidth = "7rem" }: { readonly buttonWidth?: string }) {
  return (
    <HStack
      className="border-border border-t bg-surface-subtle px-5 py-4"
      data-dialog-footer=""
      justify="end"
    >
      <Skeleton
        className="h-control-height-medium rounded-control"
        style={{ width: buttonWidth }}
      />
    </HStack>
  );
}

export function SideNavigationItemSkeleton({ labelWidth }: { readonly labelWidth: number }) {
  return (
    <div className="relative flex h-11 w-full items-center gap-3 overflow-hidden px-2">
      <Skeleton className="absolute top-1/2 left-2 size-5 -translate-y-1/2 rounded-control-small" />
      <Skeleton
        className={`relative min-w-0 flex-1 p-1.5 pl-8 ${labelLineClassName} rounded-none`}
        style={{ maxWidth: labelWidth }}
      />
    </div>
  );
}

export function ListItemRowSkeleton({
  primaryWidth,
  secondaryWidth,
}: {
  readonly primaryWidth: number;
  readonly secondaryWidth: number;
}) {
  return (
    <HStack align="center" className="border-border border-b px-4 py-3 last:border-b-0" gap="x3">
      <div className="flex min-w-0 flex-1 items-baseline gap-dimension-1">
        <Skeleton
          className={`${labelLineClassName} rounded-none`}
          style={{ maxWidth: primaryWidth }}
        />
        <Skeleton
          className={`${labelLineClassName} rounded-none`}
          style={{ maxWidth: secondaryWidth }}
        />
      </div>
      <HStack className="shrink-0" gap="x1">
        <Skeleton className="h-control-height-small w-control-height-small rounded-control" />
        <Skeleton className="h-control-height-small w-control-height-small rounded-control" />
      </HStack>
    </HStack>
  );
}

export function EmptyListSkeleton() {
  return (
    <div className="flex flex-col items-start rounded-container border border-stroke-neutral border-dashed bg-background-layer px-4 py-4">
      <Skeleton className={`${labelLineClassName} w-48 max-w-full rounded-none`} />
      <div className="mt-3">
        <Skeleton className="h-control-height-small w-28 rounded-control" />
      </div>
    </div>
  );
}

export function PublicationRowSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <Skeleton className={`${labelLineClassName} w-24 rounded-none`} />
        <Skeleton className={`mt-1 ${labelLineClassName} w-64 max-w-full rounded-none`} />
      </div>
      <Skeleton className="h-6 w-[38px] rounded-pill" />
    </div>
  );
}

export function SectionHeadingRowSkeleton({
  actionWidth = "5.5rem",
  titleWidth = "3rem",
}: {
  readonly actionWidth?: string;
  readonly titleWidth?: string;
}) {
  return (
    <HStack align="center" justify="between">
      <Skeleton className={`${labelLineClassName} rounded-none`} style={{ width: titleWidth }} />
      <Skeleton className="h-control-height-small rounded-control" style={{ width: actionWidth }} />
    </HStack>
  );
}

export function PanelSection({ children }: { readonly children: ReactNode }) {
  return <Box className="border-border border-t pt-5">{children}</Box>;
}
