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
        <div className="box-border min-h-control-height-xxlarge shrink-0 p-2">
          <div className="flex flex-col gap-dimension-2 overflow-hidden pr-12">
            <div className="flex h-control-height-small items-center pl-2">
              <WorkingCvWordmark className="h-3 w-auto shrink-0" />
            </div>
            <div className="flex h-control-height-small items-center gap-3 px-2">
              <Skeleton className="size-dimension-7 shrink-0" radius="full" />
              <Skeleton
                className="h-[calc(var(--font-size-body-small)*var(--line-height-normal))] max-w-28 flex-1"
                radius="8"
              />
            </div>
          </div>
          <Skeleton
            className="absolute top-2 right-2 size-control-height-small"
            radius="8"
          />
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
              <SideNavigationItemSkeleton
                key={item}
                labelClassName={item === 1 ? "max-w-[5.75rem]" : "max-w-[4.5rem]"}
              />
            ))}
          </div>
        </div>

        <div className="shrink-0 p-2">
          {published ? <SideNavigationItemSkeleton labelClassName="max-w-24" /> : null}
          <SideNavigationItemSkeleton labelClassName="max-w-28" />
        </div>
      </nav>

      <div className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-border border-b bg-surface/95 px-4 backdrop-blur md:hidden">
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton className="aspect-square size-control-height-small" radius="8" />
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
  const linkRowWidths = [
    { primary: "max-w-32", secondary: "max-w-28" },
    { primary: "max-w-40", secondary: "max-w-28" },
    { primary: "max-w-32", secondary: "max-w-24" },
  ] as const;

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
            <SectionHeadingRowSkeleton />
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
                        className={`block h-5 ${linkRowWidths[item]?.primary ?? "max-w-32"}`}
                        radius="8"
                      />
                      <Skeleton
                        className={`block h-4 ${linkRowWidths[item]?.secondary ?? "max-w-28"}`}
                        radius="8"
                      />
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
                ))}
              </Box>
            ) : null}
          </VStack>
        </PanelSection>
      </VStack>

      <PanelFooterSkeleton />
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
    { primaryClassName: "max-w-32", secondaryClassName: "max-w-28" },
    { primaryClassName: "max-w-40", secondaryClassName: "max-w-28" },
    { primaryClassName: "max-w-32", secondaryClassName: "max-w-24" },
  ] as const;

  return (
    <VStack className="p-5" gap="x3">
      {itemCount > 0 ? (
        <HStack justify="end">
          <Skeleton className="h-control-height-small w-28" radius="8" />
        </HStack>
      ) : null}

      {itemCount > 0 ? (
        <Box className="overflow-hidden rounded-container border border-border bg-background-neutral-weak">
          {Array.from({ length: Math.min(itemCount, 3) }, (_, item) => (
            <ListItemRowSkeleton
              key={item}
              primaryClassName={rowWidths[item]?.primaryClassName ?? "max-w-32"}
              secondaryClassName={rowWidths[item]?.secondaryClassName ?? "max-w-28"}
            />
          ))}
        </Box>
      ) : (
        <EmptyListSkeleton />
      )}
    </VStack>
  );
}
