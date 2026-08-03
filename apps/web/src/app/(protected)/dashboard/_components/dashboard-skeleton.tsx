import { WorkingCvWordmark } from "@working-cv/icon";
import { Box, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { match } from "ts-pattern";
import type { DashboardSection } from "./dashboard-sections";

interface DashboardSkeletonProps {
  activeSection?: DashboardSection;
  loadingLabel: string;
  published?: boolean;
  sectionsLabel: string;
}

export function DashboardSkeleton({
  activeSection = "profile",
  loadingLabel,
  published = false,
  sectionsLabel,
}: DashboardSkeletonProps) {
  return (
    <div
      className="flex h-dvh w-screen overflow-hidden bg-background-layer text-foreground-neutral"
      data-dashboard-skeleton-section={activeSection}
    >
      <output aria-busy="true" aria-label={loadingLabel} className="sr-only">
        {loadingLabel}
      </output>
      <nav
        aria-label={sectionsLabel}
        className="relative hidden h-full w-side-navigation-width-expanded shrink-0 flex-col overflow-x-hidden bg-background-side-navigation shadow-[inset_-1px_0_0_0_var(--stroke-neutral-muted)] md:flex"
      >
        <div className="box-border min-h-16 shrink-0 p-2">
          <div className="flex flex-col gap-3 overflow-hidden pr-12">
            <div className="flex h-10 items-center pl-2">
              <WorkingCvWordmark className="h-3 w-auto shrink-0" />
            </div>
            <div className="flex h-11 items-center gap-3 px-2">
              <Skeleton height={36} radius="full" width={36} />
              <Skeleton className="max-w-[112px] flex-1" height={14} />
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pt-2 pb-6">
          <div className="flex flex-col">
            <div className="p-1.5">
              <Skeleton height={14} width={72} />
            </div>
            {[0, 1, 2].map((item) => (
              <SideNavigationItemSkeleton key={item} labelWidth={item === 1 ? 92 : 72} />
            ))}
          </div>
        </div>

        <div className="shrink-0 p-2">
          {published ? <SideNavigationItemSkeleton labelWidth={96} /> : null}
          <SideNavigationItemSkeleton labelWidth={112} />
        </div>
      </nav>

      <div className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-border border-b bg-surface/95 px-4 backdrop-blur md:hidden">
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton height={36} radius="8" width={36} />
        </header>
        <div className="min-h-full min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
          <div className="mx-auto w-full max-w-4xl">
            <div
              className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
              data-dashboard-skeleton-panel=""
            >
              <DashboardPanelSkeleton activeSection={activeSection} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DashboardPanelSkeletonProps {
  readonly activeSection?: DashboardSection;
}

export function DashboardPanelSkeleton({ activeSection = "profile" }: DashboardPanelSkeletonProps) {
  return match(activeSection)
    .with("settings", () => <SettingsSkeleton />)
    .with("profile", () => <ProfileSkeleton />)
    .with("positions", "projects", () => <ListSkeleton />)
    .exhaustive();
}

function SideNavigationItemSkeleton({ labelWidth }: { readonly labelWidth: number }) {
  return (
    <div className="relative flex h-11 items-center px-2">
      <Skeleton
        className="absolute top-1/2 left-2 -translate-y-1/2"
        height={20}
        radius="8"
        width={20}
      />
      <Skeleton className="ml-8 flex-1" height={14} width={labelWidth} />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <>
      <VStack className="p-5" gap="x5">
        <VStack gap="x4">
          <Grid className="sm:grid-cols-2" gap="x4">
            <FieldSkeleton />
            <FieldSkeleton />
          </Grid>
          <FieldSkeleton multiline />
          <Grid className="sm:grid-cols-2" gap="x4">
            <FieldSkeleton />
            <FieldSkeleton />
          </Grid>
        </VStack>

        <Box className="border-border border-t pt-5">
          <FieldSkeleton />
        </Box>

        <Box className="border-border border-t pt-5">
          <HStack align="center" justify="between">
            <Skeleton height={14} width={48} />
            <Skeleton height={32} width={88} />
          </HStack>
        </Box>
      </VStack>

      <HStack className="border-border border-t bg-surface-subtle px-5 py-4" justify="end">
        <Skeleton height={36} width={112} />
      </HStack>
    </>
  );
}

function SettingsSkeleton() {
  return (
    <VStack className="p-5" gap="x5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Skeleton height={14} width={96} />
          <Skeleton className="mt-1" height={14} width={256} />
        </div>
        <Skeleton height={24} radius="full" width={38} />
      </div>

      <div className="flex w-full flex-col gap-dimension-2">
        <Skeleton height={14} width={72} />
        <div className="flex gap-2">
          <Skeleton className="min-w-0 flex-1" height={40} />
          <Skeleton height={36} width={112} />
        </div>
        <Skeleton height={12} width={224} />
      </div>
    </VStack>
  );
}

function ListSkeleton() {
  return (
    <VStack className="p-5" gap="x3">
      <HStack justify="end">
        <Skeleton height={32} width={112} />
      </HStack>
      <Box className="overflow-hidden rounded-container border border-border bg-background-neutral-weak">
        {[0, 1, 2].map((item) => (
          <HStack
            align="center"
            className="border-border border-b px-4 py-3 last:border-b-0"
            gap="x3"
            key={item}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton height={14} width={item === 1 ? 160 : 128} />
              <Skeleton height={12} width={item === 2 ? 96 : 112} />
            </div>
            <HStack className="shrink-0" gap="x1">
              <Skeleton height={32} radius="8" width={32} />
              <Skeleton height={32} radius="8" width={32} />
            </HStack>
          </HStack>
        ))}
      </Box>
    </VStack>
  );
}

function FieldSkeleton({ multiline = false }: { readonly multiline?: boolean }) {
  return (
    <div className="flex w-full flex-col gap-dimension-2">
      <Skeleton height={14} width={72} />
      <Skeleton height={multiline ? 94 : 40} width="100%" />
    </div>
  );
}
