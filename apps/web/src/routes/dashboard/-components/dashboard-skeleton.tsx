import { DashboardPanelHeading } from "./dashboard-panel-heading";
import { Box, Button, Flex, HStack, Skeleton, Switch, VStack } from "@working-cv/design-system";
import { PlusIcon, WorkingCvWordmark } from "@working-cv/icon";
import type { ReactNode } from "react";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { ProfileForm } from "./profile-form";
import { ProfileSettingsForm } from "./profile-settings-form";
import { m } from "~/paraglide/messages";
import { SortableRow } from "./sortable-list";
import type { DashboardEditorSection } from "./dashboard-sections";
import { getDashboardShellActions } from "./dashboard-shell-config";

const editorRows = ["first", "second", "third"];
const ignoreSave = async () => false;

interface DashboardSkeletonProps {
  readonly activeSection?: DashboardEditorSection;
  readonly loadingLabel: string;
  readonly username?: string;
  readonly avatarUrl?: string;
  readonly panel?: ReactNode;
  readonly sectionsLabel: string;
}

export function DashboardSkeleton({
  activeSection = "profile",
  loadingLabel,
  username,
  avatarUrl,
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
            {panel ?? (
              <DashboardPanelSkeleton
                activeSection={activeSection}
                username={username}
                avatarUrl={avatarUrl}
              />
            )}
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
      {Array.from({ length: rows }, (_, row) => row).map((row) => (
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

function DashboardPanelPreview({
  activeSection,
  username,
  avatarUrl,
}: {
  readonly activeSection: DashboardEditorSection;
  readonly username?: string;
  readonly avatarUrl?: string;
}) {
  if (activeSection === "settings") {
    return (
      <LayoutSkeleton>
        <ProfileSettingsForm idPrefix="skeleton-settings-" username={username} />
      </LayoutSkeleton>
    );
  }

  if (activeSection !== "profile") {
    return (
      <VStack gap="x3">
        {activeSection === "positions" ? (
          <LayoutSkeleton>
            <VStack
              className="rounded-container border border-border bg-background-layer-elevated p-dimension-5"
              gap="x3"
            >
              <HStack align="start" gap="x4" justify="between">
                <Box className="min-w-0 flex-1">
                  <p className="text-label font-medium">{m.profile_form_experience_timeline()}</p>
                  <p className="mt-dimension-1 text-body-small text-foreground-muted">
                    {m.profile_form_experience_timeline_description()}
                  </p>
                </Box>
                <Switch disabled aria-label={m.profile_form_experience_timeline()} />
              </HStack>
              <Button className="-ml-dimension-2 self-start" size="small" variant="ghost" disabled>
                {m.profile_form_experience_timeline_preview()}
              </Button>
            </VStack>
          </LayoutSkeleton>
        ) : null}
        <Flex justify="end">
          <LayoutSkeleton>
            <Button disabled prefix={<PlusIcon />} size="small" variant="outline">
              <Button.Label>
                {activeSection === "positions"
                  ? m.dashboard_add_position()
                  : activeSection === "educations"
                    ? m.dashboard_add_education()
                    : activeSection === "projects"
                      ? m.dashboard_add_project()
                      : activeSection === "papers"
                        ? m.dashboard_add_paper()
                        : m.dashboard_add_certification()}
              </Button.Label>
            </Button>
          </LayoutSkeleton>
        </Flex>
        <VStack aria-hidden="true" inert gap="x2">
          {editorRows.map((row) => (
            <SortableRow dragLabel="" key={row}>
              <HStack align="center" className="min-w-0 flex-1" gap="x2">
                <Box className="grid min-w-0 flex-1 gap-dimension-2 px-dimension-1 py-dimension-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-dimension-2">
                  <VStack className="min-w-0" gap="x1">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </VStack>
                  <Skeleton className="h-4 w-24" />
                </Box>
                <HStack gap="x1">
                  <Skeleton className="size-control-height-small shrink-0" />
                  <Skeleton className="size-control-height-small shrink-0" />
                </HStack>
              </HStack>
            </SortableRow>
          ))}
        </VStack>
      </VStack>
    );
  }

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <LayoutSkeleton>
        <ProfileForm
          idPrefix="skeleton-profile-"
          avatarUrl={avatarUrl}
          initial={null}
          onSave={ignoreSave}
        />
      </LayoutSkeleton>
    </Box>
  );
}

export function DashboardPanelSkeleton(props: {
  readonly activeSection: DashboardEditorSection;
  readonly username?: string;
  readonly avatarUrl?: string;
}) {
  return (
    <Box>
      <div aria-hidden="true">
        <DashboardPanelHeading section={props.activeSection} />
      </div>
      <DashboardPanelPreview {...props} />
    </Box>
  );
}
