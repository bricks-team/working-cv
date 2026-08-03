import { WorkingCvWordmark } from "@working-cv/icon";
import { Box, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { match } from "ts-pattern";
import { DASHBOARD_SKELETON_PANEL } from "./dashboard-layout-measurement";
import type { DashboardSection } from "./dashboard-sections";
import {
  EmptyListSkeleton,
  FieldControlSkeleton,
  ListItemRowSkeleton,
  PanelFooterSkeleton,
  PanelSection,
  PublicationRowSkeleton,
  SectionHeadingRowSkeleton,
  SideNavigationItemSkeleton,
  TagPickerFieldSkeleton,
  TextareaFieldSkeleton,
  UsernameFieldSkeleton,
} from "./dashboard-skeleton-primitives";

interface DashboardSkeletonProps {
  activeSection?: DashboardSection;
  linkCount?: number;
  listItemCount?: number;
  loadingLabel: string;
  published?: boolean;
  sectionsLabel: string;
}

export function DashboardSkeleton({
  activeSection = "profile",
  linkCount = 0,
  listItemCount = 3,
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
              <Skeleton className="size-9" radius="full" />
              <Skeleton
                className="h-[calc(var(--font-size-body-small)*var(--line-height-normal))] max-w-[112px] flex-1"
                radius="8"
              />
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pt-2 pb-6">
          <div className="flex flex-col">
            <div className="p-1.5">
              <Skeleton
                className="h-[calc(var(--font-size-body-small)*var(--line-height-normal))] w-[4.5rem]"
                radius="8"
              />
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
          <Skeleton className="size-9" radius="16" />
        </header>
        <div className="min-h-full min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
          <div className="mx-auto w-full max-w-4xl">
            <div
              className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
              {...{ [DASHBOARD_SKELETON_PANEL]: "" }}
            >
              <DashboardPanelSkeleton
                activeSection={activeSection}
                linkCount={linkCount}
                listItemCount={listItemCount}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DashboardPanelSkeletonProps {
  readonly activeSection?: DashboardSection;
  readonly linkCount?: number;
  readonly listItemCount?: number;
}

export function DashboardPanelSkeleton({
  activeSection = "profile",
  linkCount = 0,
  listItemCount = 3,
}: DashboardPanelSkeletonProps) {
  return match(activeSection)
    .with("settings", () => <SettingsSkeleton />)
    .with("profile", () => <ProfileSkeleton linkCount={linkCount} />)
    .with("positions", "projects", () => <ListSkeleton itemCount={listItemCount} />)
    .exhaustive();
}

function ProfileSkeleton({ linkCount }: { readonly linkCount: number }) {
  return (
    <>
      <VStack className="p-5" gap="x5">
        <VStack gap="x4">
          <Grid className="sm:grid-cols-2" gap="x4">
            <FieldControlSkeleton />
            <FieldControlSkeleton />
          </Grid>
          <TextareaFieldSkeleton />
          <Grid className="sm:grid-cols-2" gap="x4">
            <FieldControlSkeleton />
            <FieldControlSkeleton />
          </Grid>
        </VStack>

        <PanelSection>
          <TagPickerFieldSkeleton />
        </PanelSection>

        <PanelSection>
          <VStack gap="x3">
            <SectionHeadingRowSkeleton actionWidth="5.5rem" titleWidth="3rem" />
            {linkCount > 0 ? (
              <Box className="overflow-hidden rounded-container border border-border bg-background-neutral-weak">
                {Array.from({ length: Math.min(linkCount, 3) }, (_, item) => (
                  <HStack
                    align="center"
                    className="border-border border-b px-3 py-2 last:border-b-0"
                    gap="x3"
                    key={item}
                  >
                    <div className="min-w-0 flex-1">
                      <Skeleton
                        className="h-[calc(var(--font-size-body-small)*var(--line-height-normal))]"
                        radius="8"
                        style={{ maxWidth: item === 1 ? 160 : 128 }}
                      />
                      <Skeleton
                        className="mt-1 h-[calc(var(--font-size-caption)*var(--line-height-normal))]"
                        radius="8"
                        style={{ maxWidth: item === 2 ? 96 : 112 }}
                      />
                    </div>
                    <HStack className="shrink-0" gap="x1">
                      <Skeleton
                        className="h-control-height-small w-control-height-small"
                        radius="16"
                      />
                      <Skeleton
                        className="h-control-height-small w-control-height-small"
                        radius="16"
                      />
                    </HStack>
                  </HStack>
                ))}
              </Box>
            ) : null}
          </VStack>
        </PanelSection>
      </VStack>

      <PanelFooterSkeleton buttonWidth="7rem" />
    </>
  );
}

function SettingsSkeleton() {
  return (
    <VStack className="p-5" gap="x5">
      <PublicationRowSkeleton />
      <UsernameFieldSkeleton />
    </VStack>
  );
}

function ListSkeleton({ itemCount }: { readonly itemCount: number }) {
  const rowWidths = [
    { primary: 128, secondary: 112 },
    { primary: 160, secondary: 112 },
    { primary: 128, secondary: 96 },
  ] as const;

  return (
    <VStack className="p-5" gap="x3">
      {itemCount > 0 ? (
        <HStack justify="end">
          <Skeleton className="h-control-height-small w-28" radius="16" />
        </HStack>
      ) : null}

      {itemCount > 0 ? (
        <Box className="overflow-hidden rounded-container border border-border bg-background-neutral-weak">
          {Array.from({ length: Math.min(itemCount, 3) }, (_, item) => (
            <ListItemRowSkeleton
              key={item}
              primaryWidth={rowWidths[item]?.primary ?? 128}
              secondaryWidth={rowWidths[item]?.secondary ?? 112}
            />
          ))}
        </Box>
      ) : (
        <EmptyListSkeleton />
      )}
    </VStack>
  );
}
