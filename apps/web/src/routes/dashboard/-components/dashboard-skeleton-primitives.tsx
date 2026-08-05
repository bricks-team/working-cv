import { Box, Field, HStack, Skeleton } from "@working-cv/design-system";
import type { ReactNode } from "react";

/** Body-small / caption line boxes: font-size × normal line-height (unitless token is not a valid CSS length alone). */
const labelLineClassName = "h-[calc(var(--font-size-body-small)*var(--line-height-normal))]";
const captionLineClassName = "h-[calc(var(--font-size-caption)*var(--line-height-normal))]";
/** Matches `text-sm leading-5` used by loaded section headings (not Field.Label's 1.5 line-height). */
const tightBodyLineClassName = "h-5";

export function FieldControlSkeleton({
  controlClassName = "h-control-height-large w-full",
  labelClassName = "w-[4.5rem]",
}: {
  readonly controlClassName?: string;
  readonly labelClassName?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} ${labelClassName}`} radius="8" />
      <Skeleton className={controlClassName} radius="10" />
    </Field.Root>
  );
}

export function TextareaFieldSkeleton({
  labelClassName = "w-[4.5rem]",
}: {
  readonly labelClassName?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} ${labelClassName}`} radius="8" />
      <Skeleton className="min-h-[94px] w-full" radius="10" />
    </Field.Root>
  );
}

export function TagPickerFieldSkeleton({
  labelClassName = "w-[4.5rem]",
}: {
  readonly labelClassName?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} ${labelClassName}`} radius="8" />
      <div className="flex flex-col gap-dimension-2">
        <div className="flex flex-wrap gap-between-chips" />
        <div className="flex flex-wrap items-center gap-dimension-2">
          <Skeleton className="h-control-height-large min-w-40 w-40" radius="10" />
          <Skeleton className="h-control-height-large min-w-0 flex-1" radius="10" />
          <Skeleton
            className="aspect-square h-control-height-small w-control-height-small shrink-0"
            radius="8"
          />
        </div>
      </div>
    </Field.Root>
  );
}

export function UsernameFieldSkeleton() {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} w-[4.5rem]`} radius="8" />
      <div className="flex gap-2">
        <Skeleton className="h-control-height-large min-w-0 flex-1" radius="10" />
        <Skeleton className="h-control-height-medium w-28 shrink-0" radius="10" />
      </div>
      <Field.Footer>
        <Skeleton className={`${captionLineClassName} w-56 max-w-full`} radius="8" />
      </Field.Footer>
    </Field.Root>
  );
}

export function PanelFooterSkeleton({
  buttonClassName = "w-28",
}: {
  readonly buttonClassName?: string;
}) {
  return (
    <HStack
      className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
      data-dialog-footer=""
      justify="end"
    >
      <Skeleton className={`h-control-height-medium ${buttonClassName}`} radius="10" />
    </HStack>
  );
}

export function SideNavigationItemSkeleton({
  labelClassName,
}: {
  readonly labelClassName: string;
}) {
  return (
    <div className="relative flex h-control-height-medium w-full items-center gap-3 overflow-hidden rounded-navigation-item px-2">
      <Skeleton
        className="absolute top-1/2 left-2 aspect-square size-5 -translate-y-1/2"
        radius="8"
      />
      <div className="relative flex min-h-0 min-w-0 flex-1 items-center p-1.5 pl-9">
        <Skeleton className={`${labelLineClassName} w-full ${labelClassName}`} radius="8" />
      </div>
    </div>
  );
}

export function ListItemRowSkeleton({
  primaryClassName,
  secondaryClassName,
}: {
  readonly primaryClassName: string;
  readonly secondaryClassName: string;
}) {
  return (
    <HStack
      align="center"
      className="border-border border-b px-dimension-4 py-dimension-3 last:border-b-0"
      gap="x3"
    >
      <div className="flex min-w-0 flex-1 items-baseline gap-dimension-1">
        <Skeleton className={`${labelLineClassName} ${primaryClassName}`} radius="8" />
        <Skeleton className={`${labelLineClassName} ${secondaryClassName}`} radius="8" />
      </div>
      <HStack className="shrink-0" gap="x1">
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          radius="8"
        />
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          radius="8"
        />
      </HStack>
    </HStack>
  );
}

export function EmptyListSkeleton() {
  return (
    <div className="flex flex-col items-start py-dimension-4">
      <Skeleton className={`block ${labelLineClassName} w-48 max-w-full`} radius="8" />
      <div className="mt-3">
        <Skeleton className="h-control-height-small w-28" radius="8" />
      </div>
    </div>
  );
}

export function PublicationRowSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <Skeleton className={`block ${labelLineClassName} w-24`} radius="8" />
        <Skeleton
          className={`mt-dimension-1 block ${labelLineClassName} w-64 max-w-full`}
          radius="8"
        />
      </div>
      <Skeleton className="h-6 w-[38px] shrink-0" radius="full" />
    </div>
  );
}

export function SectionHeadingRowSkeleton({
  actionClassName = "w-[5.5rem]",
  titleClassName = "w-12",
}: {
  readonly actionClassName?: string;
  readonly titleClassName?: string;
}) {
  return (
    <HStack align="center" justify="between">
      <Skeleton className={`${tightBodyLineClassName} ${titleClassName}`} radius="8" />
      <Skeleton className={`h-control-height-small ${actionClassName}`} radius="8" />
    </HStack>
  );
}

export function PanelSection({ children }: { readonly children: ReactNode }) {
  return <Box className="border-border border-t pt-dimension-5">{children}</Box>;
}
