import { PlusIcon } from "@working-cv/icon";
import { Box, Button, cn, Field, HStack, Skeleton } from "@working-cv/design-system";
import type { ReactNode } from "react";

/** Body-small / caption line boxes: font-size × normal line-height (unitless token is not a valid CSS length alone). */
const labelLineClassName = "h-[calc(var(--font-size-body-small)*var(--line-height-normal))]";
const captionLineClassName = "h-[calc(var(--font-size-caption)*var(--line-height-normal))]";
/** Matches `text-sm leading-5` used by loaded section headings (not Field.Label's 1.5 line-height). */
const tightBodyLineClassName = "h-5";

function ControlSkeleton({
  className,
  lineClassName = "w-2/5 max-w-40",
  multiline = false,
  paddingClassName = "px-dimension-3",
  sizingLabel,
}: {
  readonly className?: string;
  readonly lineClassName?: string;
  readonly multiline?: boolean;
  readonly paddingClassName?: string;
  readonly sizingLabel?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative box-border inline-flex h-control-height-medium items-center rounded-control border border-stroke-control bg-background-layer",
        paddingClassName,
        multiline &&
          "min-h-[94px] flex-col items-start justify-start gap-dimension-2 py-dimension-3",
        className,
      )}
      data-dashboard-control-skeleton=""
    >
      {sizingLabel ? (
        <>
          <Skeleton
            className={cn(
              "absolute top-1/2 left-dimension-3-5 -translate-y-1/2",
              tightBodyLineClassName,
              lineClassName,
            )}
            radius="8"
          />
          <span className="invisible whitespace-nowrap text-body-small leading-5">
            {sizingLabel}
          </span>
          <span className="invisible size-4 shrink-0" />
        </>
      ) : (
        <Skeleton className={cn(tightBodyLineClassName, lineClassName)} radius="8" />
      )}
      {multiline ? <Skeleton className={`${tightBodyLineClassName} w-1/4`} radius="8" /> : null}
    </div>
  );
}

export function ButtonSkeleton({
  label,
  prefix = false,
  size = "medium",
}: {
  readonly label: string;
  readonly prefix?: boolean;
  readonly size?: "medium" | "small";
}) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 self-start"
      data-dashboard-button-skeleton=""
    >
      <Button
        aria-hidden="true"
        className="invisible"
        disabled
        prefix={prefix ? <PlusIcon /> : undefined}
        size={size}
        tabIndex={-1}
      >
        {label}
      </Button>
      <Skeleton className="absolute inset-0" radius={size === "small" ? "8" : "10"} />
    </span>
  );
}

export function FieldControlSkeleton({
  controlClassName = "h-control-height-medium w-full",
  labelClassName = "w-[4.5rem]",
}: {
  readonly controlClassName?: string;
  readonly labelClassName?: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} ${labelClassName}`} radius="8" />
      <ControlSkeleton className={controlClassName} />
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
      <ControlSkeleton className="w-full" lineClassName="w-1/3 max-w-56" multiline />
    </Field.Root>
  );
}

export function TagPickerFieldSkeleton({
  labelClassName = "w-[4.5rem]",
  placeholder,
}: {
  readonly labelClassName?: string;
  readonly placeholder: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} ${labelClassName}`} radius="8" />
      <div className="flex flex-col gap-dimension-2">
        <div className="flex flex-wrap gap-between-chips" />
        <div className="flex flex-wrap items-center gap-dimension-2">
          <ControlSkeleton
            className="min-w-40"
            lineClassName="w-3/5"
            paddingClassName="pl-dimension-3 pr-dimension-8"
            sizingLabel={placeholder}
          />
          <ControlSkeleton className="min-w-0 flex-1" lineClassName="w-2/5 max-w-48" />
          <Skeleton
            className="aspect-square h-control-height-small w-control-height-small shrink-0"
            data-dashboard-button-skeleton=""
            radius="8"
          />
        </div>
      </div>
    </Field.Root>
  );
}

export function UsernameFieldSkeleton({ saveLabel }: { readonly saveLabel: string }) {
  return (
    <Field.Root>
      <Skeleton className={`${labelLineClassName} w-[4.5rem]`} radius="8" />
      <div className="flex gap-2">
        <ControlSkeleton className="min-w-0 flex-1" lineClassName="w-1/3 max-w-48" />
        <ButtonSkeleton label={saveLabel} />
      </div>
      <Field.Footer>
        <Skeleton className={`${captionLineClassName} w-56 max-w-full`} radius="8" />
      </Field.Footer>
    </Field.Root>
  );
}

export function PanelFooterSkeleton({ buttonLabel }: { readonly buttonLabel: string }) {
  return (
    <HStack
      className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
      data-dialog-footer=""
      justify="end"
    >
      <ButtonSkeleton label={buttonLabel} />
    </HStack>
  );
}

export function SideNavigationItemSkeleton({
  labelClassName,
}: {
  readonly labelClassName: string;
}) {
  return (
    <div
      className="relative flex h-control-height-medium w-full items-center gap-3 overflow-hidden rounded-navigation-item px-2"
      data-dashboard-skeleton-navigation-item=""
    >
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
      className="min-h-dimension-16 rounded-control px-dimension-2 py-dimension-2"
      data-dashboard-list-item-skeleton=""
      gap="x2"
    >
      <div className="flex size-control-height-small shrink-0 items-center justify-center">
        <Skeleton className="h-dimension-1 w-dimension-4" radius="8" />
      </div>
      <div className="grid min-w-0 flex-1 gap-dimension-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex min-w-0 flex-col gap-dimension-1 px-dimension-2 py-dimension-1">
          <Skeleton className={`${tightBodyLineClassName} w-full ${primaryClassName}`} radius="8" />
          <Skeleton className={`h-4 w-full ${secondaryClassName}`} radius="8" />
        </div>
        <Skeleton className="h-4 w-28 max-w-full" radius="8" />
      </div>
      <HStack className="shrink-0" gap="x1">
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          data-dashboard-button-skeleton=""
          radius="8"
        />
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          data-dashboard-button-skeleton=""
          radius="8"
        />
      </HStack>
    </HStack>
  );
}

export function EmptyListRowSkeleton() {
  return (
    <div
      className="relative flex items-baseline gap-dimension-1 px-dimension-4 py-dimension-4 pr-[calc(var(--control-height-small)*2+var(--dimension-5))]"
      data-dashboard-list-item-skeleton=""
    >
      <Skeleton className={`${labelLineClassName} max-w-32 flex-1`} radius="8" />
      <Skeleton className={`${labelLineClassName} max-w-28 flex-1`} radius="8" />
      <HStack className="absolute top-1/2 right-dimension-4 -translate-y-1/2" gap="x1">
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          radius="8"
        />
        <Skeleton
          className="aspect-square h-control-height-small w-control-height-small"
          radius="8"
        />
      </HStack>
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
  actionLabel,
  titleClassName = "w-12",
}: {
  readonly actionLabel: string;
  readonly titleClassName?: string;
}) {
  return (
    <HStack align="center" justify="between">
      <Skeleton className={`${tightBodyLineClassName} ${titleClassName}`} radius="8" />
      <ButtonSkeleton label={actionLabel} prefix size="small" />
    </HStack>
  );
}

export function PanelSection({ children }: { readonly children: ReactNode }) {
  return <Box className="border-border border-t pt-dimension-5">{children}</Box>;
}
