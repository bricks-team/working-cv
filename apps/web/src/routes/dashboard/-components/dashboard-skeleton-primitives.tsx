import { PlusIcon, SelectorIcon } from "@working-cv/icon";
import {
  Box,
  Button,
  cn,
  Field,
  Flex,
  Grid,
  HStack,
  Skeleton,
  VStack,
} from "@working-cv/design-system";
import type { ReactNode } from "react";

const labelLineClassName = "h-[calc(var(--font-size-body-small)*var(--line-height-normal))]";
const captionLineClassName = "h-[calc(var(--font-size-caption)*var(--line-height-normal))]";
const tightBodyLineClassName = "h-5";

function ControlSkeleton({
  className,
  lineClassName = "w-2/5 max-w-40",
  multiline = false,
  paddingClassName = "px-dimension-3",
  showValue = false,
  sizingLabel,
}: {
  readonly className?: string;
  readonly lineClassName?: string;
  readonly multiline?: boolean;
  readonly paddingClassName?: string;
  readonly showValue?: boolean;
  readonly sizingLabel?: string;
}) {
  return (
    <Flex
      align={multiline ? "start" : "center"}
      aria-hidden="true"
      className={cn(
        "relative box-border h-control-height-medium rounded-control border border-stroke-control bg-background-layer",
        paddingClassName,
        multiline && "min-h-[94px] py-dimension-3",
        className,
      )}
      data-dashboard-control-skeleton=""
      direction={multiline ? "column" : undefined}
      gap={multiline ? "x2" : undefined}
      inline
      justify={multiline ? "start" : undefined}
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
      ) : showValue ? (
        <Skeleton className={cn(tightBodyLineClassName, lineClassName)} radius="8" />
      ) : null}
    </Flex>
  );
}

export function ButtonSkeleton({
  className,
  label,
  prefix = false,
  size = "medium",
  suffix = false,
}: {
  readonly className?: string;
  readonly label: string;
  readonly prefix?: boolean;
  readonly size?: "medium" | "small";
  readonly suffix?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex shrink-0 self-start", className)}
      data-dashboard-button-skeleton=""
    >
      <Button
        aria-hidden="true"
        className="invisible"
        disabled
        prefix={prefix ? <PlusIcon /> : undefined}
        size={size}
        suffix={suffix ? <SelectorIcon /> : undefined}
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
      <Skeleton className={cn(labelLineClassName, labelClassName)} radius="8" />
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
      <Field.Header>
        <HStack align="center" gap="x1">
          <Skeleton className={cn(labelLineClassName, labelClassName)} radius="8" />
          <Skeleton className="size-control-height-xsmall shrink-0" radius="full" />
        </HStack>
      </Field.Header>
      <ControlSkeleton className="w-full" lineClassName="w-1/3 max-w-56" multiline />
    </Field.Root>
  );
}

export function UsernameFieldSkeleton({
  description,
  label,
  saveLabel,
}: {
  readonly description: string;
  readonly label: string;
  readonly saveLabel: string;
}) {
  return (
    <Field.Root>
      <Flex align="center" className="h-[calc(var(--font-size-label)*var(--line-height-normal))]">
        <SizedLineSkeleton
          className={labelLineClassName}
          label={label}
          textClassName="font-medium text-label"
        />
      </Flex>
      <HStack gap="x2">
        <ControlSkeleton className="min-w-0 flex-1" lineClassName="w-1/3 max-w-48" showValue />
        <ButtonSkeleton label={saveLabel} />
      </HStack>
      <Field.Footer>
        <Box aria-hidden="true" className="relative min-w-0 flex-1">
          <p className="invisible text-caption">{description}</p>
          <Skeleton className={cn("absolute inset-0 w-full", captionLineClassName)} radius="8" />
        </Box>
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

export function SideNavigationItemSkeleton({ label }: { readonly label: string }) {
  return (
    <HStack
      align="center"
      className="relative h-control-height-medium w-full overflow-hidden rounded-navigation-item px-2"
      data-dashboard-skeleton-navigation-item=""
      gap="x3"
    >
      <Skeleton
        className="absolute top-1/2 left-2 aspect-square size-5 -translate-y-1/2"
        radius="8"
      />
      <Flex align="center" className="relative min-h-0 min-w-0 flex-1 p-1.5 pl-9">
        <SizedLineSkeleton className={labelLineClassName} label={label} />
      </Flex>
    </HStack>
  );
}

export function SideNavigationGroupLabelSkeleton({ label }: { readonly label: string }) {
  return (
    <Flex align="center" className="h-dimension-8 shrink-0 px-1.5">
      <SizedLineSkeleton className={labelLineClassName} label={label} />
    </Flex>
  );
}

/** Sizes a skeleton line from the real copy so every locale keeps the same width. */
function SizedLineSkeleton({
  className,
  label,
  textClassName = "font-medium text-body-small",
}: {
  readonly className: string;
  readonly label: string;
  readonly textClassName?: string;
}) {
  return (
    <span className="relative inline-flex max-w-full">
      <span
        aria-hidden="true"
        className={cn("invisible truncate whitespace-nowrap leading-normal", textClassName)}
      >
        {label}
      </span>
      <Skeleton className={cn("absolute top-1/2 left-0 w-full -translate-y-1/2", className)} />
    </span>
  );
}

export function SideNavigationAccountSkeleton({
  captionLabel,
  handleLabel,
}: {
  readonly captionLabel: string;
  readonly handleLabel?: string;
}) {
  return (
    <HStack
      align="center"
      className="min-h-11 w-full min-w-0 overflow-hidden px-dimension-1-5"
      data-dashboard-skeleton-account=""
      gap="x2"
    >
      <Skeleton className="size-dimension-8 shrink-0" radius="full" />
      <VStack className="min-w-0 flex-1">
        {handleLabel ? (
          <SizedLineSkeleton className="h-5" label={handleLabel} />
        ) : (
          <Flex align="center" className="h-5">
            <Skeleton className="h-[calc(var(--font-size-body-small)*var(--line-height-normal))] w-28 max-w-full" />
          </Flex>
        )}
        <SizedLineSkeleton
          className={captionLineClassName}
          label={captionLabel}
          textClassName="text-caption"
        />
      </VStack>
      <Skeleton className="size-component-icon-small shrink-0" radius="8" />
    </HStack>
  );
}

export function ListItemRowSkeleton({
  className,
  metadataClassName,
  primaryClassName,
  secondaryClassName,
}: {
  readonly className?: string;
  readonly metadataClassName: string;
  readonly primaryClassName: string;
  readonly secondaryClassName: string;
}) {
  return (
    <HStack
      align="center"
      className={cn(
        "h-[calc(var(--dimension-16)+var(--dimension-8))] rounded-container border border-border bg-background-layer-elevated px-dimension-3 py-dimension-3 sm:h-dimension-16 sm:rounded-control sm:px-dimension-2 sm:py-dimension-2",
        className,
      )}
      data-dashboard-list-item-skeleton=""
      gap="x2"
    >
      <Flex
        align="center"
        className="size-control-height-small shrink-0"
        data-dashboard-drag-handle-skeleton=""
        justify="center"
      >
        <Skeleton className="size-dimension-4" radius="8" />
      </Flex>
      <HStack align="center" className="min-w-0 flex-1" gap="x2">
        <Box className="h-auto min-w-0 flex-1 px-dimension-1 py-dimension-1 sm:px-dimension-2">
          <Grid
            className="min-w-0 flex-1 grid-cols-1 gap-dimension-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            data-dashboard-list-copy-skeleton=""
          >
            <VStack className="min-w-0" gap="x1">
              <Skeleton
                className={cn(tightBodyLineClassName, "w-full", primaryClassName)}
                radius="8"
              />
              <Skeleton className={cn("h-4 w-full", secondaryClassName)} radius="8" />
            </VStack>
            <Skeleton className={cn("h-4 w-full", metadataClassName)} radius="8" />
          </Grid>
        </Box>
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
    </HStack>
  );
}

export function EmptyListRowSkeleton({ label }: { readonly label: string }) {
  return (
    <Flex align="center" className="h-full px-dimension-6" data-dashboard-list-item-skeleton="">
      <span className="relative inline-flex max-w-full">
        <span
          aria-hidden="true"
          className="invisible truncate whitespace-nowrap font-semibold text-body-small leading-normal"
        >
          {label}
        </span>
        <Skeleton
          className={cn(labelLineClassName, "absolute top-1/2 left-0 w-full -translate-y-1/2")}
        />
      </span>
    </Flex>
  );
}

export function CopyBlockSkeleton({
  description,
  descriptionClassName = "max-w-64",
  title,
  titleClassName = "max-w-24",
}: {
  readonly description: string;
  readonly descriptionClassName?: string;
  readonly title: string;
  readonly titleClassName?: string;
}) {
  return (
    <Box aria-hidden="true" className="relative min-w-0 flex-1 overflow-hidden">
      <p className="invisible text-label font-medium">{title}</p>
      <p className="invisible mt-dimension-1 text-body-small">{description}</p>
      <Skeleton
        className={cn("absolute top-0 left-0 w-full", labelLineClassName, titleClassName)}
        radius="8"
      />
      <Skeleton
        className={cn(
          "absolute top-[calc(var(--font-size-body-small)*var(--line-height-normal)+var(--dimension-1))] bottom-0 left-0 w-full",
          descriptionClassName,
        )}
        radius="8"
      />
    </Box>
  );
}

export function PublicationRowSkeleton({
  description,
  title,
}: {
  readonly description: string;
  readonly title: string;
}) {
  return (
    <Flex align="center" gap="x3" justify="between" wrap="wrap">
      <CopyBlockSkeleton description={description} title={title} />
      <Skeleton className="h-6 w-[38px] shrink-0" radius="full" />
    </Flex>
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
      <Skeleton className={cn(tightBodyLineClassName, titleClassName)} radius="8" />
      <ButtonSkeleton label={actionLabel} prefix size="small" />
    </HStack>
  );
}

export function PanelSection({ children }: { readonly children: ReactNode }) {
  return <Box className="border-border border-t pt-dimension-5">{children}</Box>;
}
