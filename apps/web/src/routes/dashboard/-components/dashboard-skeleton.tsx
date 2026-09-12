import { Box, Flex, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import type { ReactNode } from "react";
import type { DashboardEditorSection } from "./dashboard-sections";
import { getDashboardShellActions } from "./dashboard-shell-config";

const navigationRows = ["profile", "experience", "education", "projects", "certifications"];
const settingsSections = [
  { key: "publishing", rows: ["username", "visibility", "explore"] },
  { key: "import", rows: ["resume", "github"] },
  { key: "export", rows: ["pdf", "data"] },
  { key: "preferences", rows: ["language"] },
] as const;
const editorRows = ["first", "second", "third"];
const profileFields = ["display-name", "headline", "bio", "phone", "address", "location"];
const insightRanges = ["day", "week", "month", "custom"];
const insightCards = ["total", "views", "visitors"];

interface DashboardSkeletonProps {
  readonly activeSection?: DashboardEditorSection;
  readonly loadingLabel: string;
  readonly panel?: ReactNode;
  readonly sectionsLabel: string;
}

export function DashboardSkeleton({
  activeSection = "profile",
  loadingLabel,
  panel,
  sectionsLabel,
}: DashboardSkeletonProps) {
  return (
    <Flex className="min-h-dvh w-full bg-background-layer text-foreground-neutral">
      <output aria-busy="true" aria-label={loadingLabel} className="sr-only">
        {loadingLabel}
      </output>
      <nav
        aria-label={sectionsLabel}
        className="sticky top-0 hidden h-dvh w-side-navigation-width-expanded shrink-0 flex-col overflow-hidden bg-background-side-navigation shadow-[inset_-1px_0_0_0_var(--stroke-neutral-muted)] md:flex"
      >
        <Box className="relative min-h-dimension-13 shrink-0 p-2">
          <Flex align="center" className="h-control-height-medium overflow-hidden pr-12 pl-2">
            <WorkingCvWordmark className="relative top-px h-3 w-auto shrink-0" />
          </Flex>
          <Skeleton
            className="absolute top-dimension-1-5 right-2 size-control-height-medium"
            radius="8"
          />
        </Box>

        <VStack className="min-h-0 flex-1 px-2 pt-2" gap="x2">
          <NavigationGroup rows={getDashboardShellActions().length} />
          <NavigationGroup rows={1} />
          <NavigationGroup rows={1} />
        </VStack>

        <VStack className="shrink-0 p-2" gap="x1">
          <HStack align="center" className="min-h-11 px-dimension-1-5" gap="x2">
            <Skeleton className="size-dimension-8 shrink-0" radius="full" />
            <VStack className="min-w-0 flex-1" gap="x1">
              <Skeleton className="h-4 w-24" radius="8" />
              <Skeleton className="h-3 w-20" radius="8" />
            </VStack>
            <Skeleton className="size-component-icon-small shrink-0" radius="8" />
          </HStack>
        </VStack>
      </nav>

      <Box className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-border border-b bg-surface/95 px-global-gutter backdrop-blur md:hidden">
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton className="size-control-height-medium" radius="10" />
        </header>
        <Box className="min-w-0 flex-1 px-global-gutter py-4 lg:px-7 lg:py-6">
          <Box className="mx-auto w-full max-w-4xl">
            {panel ?? <DashboardPanelSkeleton activeSection={activeSection} />}
          </Box>
        </Box>
      </Box>
    </Flex>
  );
}

function NavigationGroup({ rows }: { readonly rows: number }) {
  return (
    <VStack gap="x1">
      <Flex align="center" className="h-dimension-8 px-1.5">
        <Skeleton className="h-4 w-20" radius="8" />
      </Flex>
      {navigationRows.slice(0, rows).map((row) => (
        <NavigationRow key={row} />
      ))}
    </VStack>
  );
}

function NavigationRow() {
  return (
    <HStack align="center" className="h-control-height-medium px-2" gap="x3">
      <Skeleton className="size-5 shrink-0" radius="8" />
      <Skeleton className="h-4 w-28" radius="8" />
    </HStack>
  );
}

function DashboardPanelSkeleton({
  activeSection,
}: {
  readonly activeSection: DashboardEditorSection;
}) {
  if (activeSection === "settings") {
    return (
      <VStack gap="x6">
        {settingsSections.map((section) => (
          <Box key={section.key}>
            <Skeleton className="mb-dimension-2 ml-dimension-1 h-4 w-24" radius="8" />
            <VStack
              className="rounded-container border border-border bg-background-layer-elevated p-dimension-5"
              gap="x5"
            >
              {section.rows.map((row) => (
                <Box
                  className="border-border border-b pb-dimension-5 last:border-0 last:pb-0"
                  key={row}
                >
                  <Skeleton className="h-4 w-28" radius="8" />
                  <Skeleton className="mt-dimension-2 h-4 w-3/5" radius="8" />
                </Box>
              ))}
            </VStack>
          </Box>
        ))}
      </VStack>
    );
  }

  if (activeSection !== "profile") {
    return (
      <VStack gap="x3">
        <Flex justify="end">
          <Skeleton className="h-control-height-small w-28" radius="8" />
        </Flex>
        {editorRows.map((row) => (
          <HStack
            className="h-dimension-16 rounded-control border border-border bg-background-layer-elevated px-dimension-3"
            gap="x3"
            key={row}
          >
            <Skeleton className="size-dimension-4 shrink-0" radius="8" />
            <VStack className="min-w-0 flex-1" gap="x1">
              <Skeleton className="h-5 w-2/5" radius="8" />
              <Skeleton className="h-4 w-1/3" radius="8" />
            </VStack>
            <Skeleton className="h-4 w-24" radius="8" />
          </HStack>
        ))}
      </VStack>
    );
  }

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <VStack className="p-dimension-5" gap="x5">
        <HStack align="center" gap="x3">
          <Skeleton className="size-dimension-10 shrink-0" radius="full" />
          <VStack className="min-w-0 flex-1" gap="x1">
            <Skeleton className="h-5 w-24" radius="8" />
            <Skeleton className="h-4 w-36" radius="8" />
          </VStack>
          <Skeleton className="h-control-height-small w-28" radius="8" />
        </HStack>
        <Box className="border-border border-t" />
        <Box className="grid gap-dimension-4 sm:grid-cols-2">
          {profileFields.map((field) => (
            <VStack className={field === "bio" ? "sm:col-span-2" : undefined} gap="x2" key={field}>
              <Skeleton className="h-4 w-20" radius="8" />
              <Skeleton
                className={field === "bio" ? "h-24 w-full" : "h-control-height-medium w-full"}
                radius="10"
              />
            </VStack>
          ))}
        </Box>
      </VStack>
      <Flex
        className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
        justify="end"
      >
        <Skeleton className="h-control-height-medium w-24" radius="10" />
      </Flex>
    </Box>
  );
}

export function InsightsPanelSkeleton() {
  return (
    <Box
      aria-hidden="true"
      className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
    >
      <Flex className="flex-col gap-dimension-3 border-border border-b px-dimension-5 py-dimension-4 md:flex-row md:items-center md:justify-between">
        <VStack gap="x1">
          <Skeleton className="h-4 w-24" radius="8" />
          <Skeleton className="h-4 w-20" radius="8" />
        </VStack>
        <HStack className="flex-wrap" gap="x2">
          {insightRanges.map((range) => (
            <Skeleton className="h-dimension-9 w-24" key={range} radius="full" />
          ))}
        </HStack>
      </Flex>
      <Box className="p-dimension-5">
        <Flex className="flex-col gap-3 sm:flex-row" gap="x3">
          {insightCards.map((card) => (
            <Box className="flex-1 rounded-container border border-border p-4" key={card}>
              <Skeleton className="h-5 w-2/5" radius="8" />
              <Skeleton className="mt-dimension-1 h-8 w-1/4" radius="8" />
            </Box>
          ))}
        </Flex>
        <Skeleton className="mt-dimension-4 h-40 w-full" radius="16" />
      </Box>
    </Box>
  );
}
