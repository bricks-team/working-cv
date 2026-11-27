import { DashboardPanelHeading } from "./dashboard-panel-heading";
import { Box, Button, Flex, HStack, Skeleton, Switch, VStack } from "@working-cv/design-system";
import { PlusIcon } from "@working-cv/icon";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { ProfileForm } from "./profile-form";
import { ProfileSettingsForm } from "./profile-settings-form";
import { m } from "~/paraglide/messages";
import { SortableRow } from "./sortable-list";
import type { DashboardEditorSection } from "./dashboard-sections";

const editorRows = ["first", "second", "third"];
const ignoreSave = async () => false;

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
