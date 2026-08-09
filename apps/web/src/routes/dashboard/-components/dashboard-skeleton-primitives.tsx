import { PlusIcon } from "@working-cv/icon";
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
  sizingLabel,
}: {
  readonly className?: string;
  readonly lineClassName?: string;
  readonly multiline?: boolean;
  readonly paddingClassName?: string;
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
      ) : (
        <Skeleton className={cn(tightBodyLineClassName, lineClassName)} radius="8" />
      )}
      {multiline ? <Skeleton className={cn(tightBodyLineClassName, "w-1/4")} radius="8" /> : null}
    </Flex>
  );
}

export function ButtonSkeleton({
  className,
  label,
  prefix = false,
  size = "medium",
}: {
  readonly className?: string;
  readonly label: string;
  readonly prefix?: boolean;
  readonly size?: "medium" | "small";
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

export function TagPickerFieldSkeleton({
  labelClassName = "w-[4.5rem]",
  placeholder,
}: {
  readonly labelClassName?: string;
  readonly placeholder: string;
}) {
  return (
    <Field.Root>
      <Skeleton className={cn(labelLineClassName, labelClassName)} radius="8" />
      <ControlSkeleton
        className="w-full"
        lineClassName="w-1/3 max-w-56"
        paddingClassName="pr-dimension-9 pl-dimension-3"
        sizingLabel={placeholder}
      />
    </Field.Root>
  );
}

export function UsernameFieldSkeleton({ saveLabel }: { readonly saveLabel: string }) {
  return (
    <Field.Root>
      <Skeleton className={cn(labelLineClassName, "w-[4.5rem]")} radius="8" />
      <HStack gap="x2">
        <ControlSkeleton className="min-w-0 flex-1" lineClassName="w-1/3 max-w-48" />
        <ButtonSkeleton label={saveLabel} />
      </HStack>
      <Field.Footer>
        <Skeleton className={cn(captionLineClassName, "w-56 max-w-full")} radius="8" />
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
        <Skeleton className={cn(labelLineClassName, "w-full", labelClassName)} radius="8" />
      </Flex>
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

export function EmptyListRowSkeleton() {
  return (
    <Flex
      align="baseline"
      className="relative px-dimension-4 py-dimension-4 pr-[calc(var(--control-height-small)*2+var(--dimension-5))]"
      data-dashboard-list-item-skeleton=""
      gap="x1"
    >
      <Skeleton className={cn(labelLineClassName, "max-w-32 flex-1")} radius="8" />
      <Skeleton className={cn(labelLineClassName, "max-w-28 flex-1")} radius="8" />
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
