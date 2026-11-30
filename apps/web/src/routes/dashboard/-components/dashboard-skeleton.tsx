import { DashboardPanelHeading } from "./dashboard-panel-heading";
import {
  Box,
  Button,
  Flex,
  Grid,
  HStack,
  Skeleton,
  Switch,
  VStack,
} from "@working-cv/design-system";
import { PlusIcon } from "@working-cv/icon";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { m } from "~/paraglide/messages";
import type { DashboardEditorSection } from "./dashboard-sections";

import styles from "./dashboard-skeleton.module.css";
import { dashboardEmptyListClassName } from "./dashboard-layout-measurement";

const profileFieldPairs = ["identity", "contact", "location"];
const settingsCards = {
  publishing: ["username", "visibility", "share", "discoverability"],
  import: ["file", "service"],
  export: ["pdf", "data"],
  preferences: ["language"],
  account: ["delete"],
} as const;

function DashboardPanelPreview({
  activeSection,
}: {
  readonly activeSection: DashboardEditorSection;
}) {
  if (activeSection !== "profile" && activeSection !== "settings") {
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
                      : activeSection === "openSource"
                        ? m.cv_add_open_source()
                        : activeSection === "papers"
                          ? m.dashboard_add_paper()
                          : activeSection === "awards"
                            ? m.award_form_add()
                            : m.dashboard_add_certification()}
              </Button.Label>
            </Button>
          </LayoutSkeleton>
        </Flex>
        <Flex align="center" className={dashboardEmptyListClassName}>
          <Skeleton className="mx-dimension-6 h-5 w-40 max-w-full" />
        </Flex>
      </VStack>
    );
  }

  if (activeSection === "settings") {
    return (
      <Box>
        <HStack gap="x2" className="mb-dimension-6">
          <Skeleton className="h-dimension-10 w-20" />
          <Skeleton className="h-dimension-10 w-20" />
        </HStack>
        <VStack gap="x6">
          {Object.entries(settingsCards).map(([card, rows]) => (
            <Box as="section" key={card}>
              <VStack className="px-dimension-1 pb-dimension-2">
                <Skeleton className={`w-24 ${styles.label}`} />
              </VStack>
              <VStack
                className={`overflow-hidden rounded-container border border-border bg-background-layer-elevated p-dimension-5 ${styles[card]}`}
                gap="x5"
                justify="between"
              >
                {rows.map((row) => (
                  <Grid
                    className="items-center sm:grid-cols-[minmax(0,1fr)_auto]"
                    gap="x2"
                    key={row}
                  >
                    <VStack gap="x1">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-4 w-48 max-w-full" />
                    </VStack>
                    <Skeleton className="h-control-height-medium w-24" />
                  </Grid>
                ))}
              </VStack>
            </Box>
          ))}
        </VStack>
      </Box>
    );
  }

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <VStack className="p-dimension-5" gap="x5">
        <HStack align="center" gap="x3">
          <Skeleton className="size-dimension-10 shrink-0" radius="full" />
          <VStack className="min-w-0 flex-1" gap="x1">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-3/4 max-w-52" />
          </VStack>
          <Skeleton className="h-control-height-small w-16 shrink-0" />
        </HStack>
        <Box className="border-t border-border" />
        <VStack gap="x4">
          {profileFieldPairs.map((pair) => (
            <Box key={pair}>
              {pair === "contact" ? (
                <VStack className="mb-dimension-4" gap="x2">
                  <Skeleton className="h-7 w-24" />
                  <Skeleton className={styles.biography} />
                </VStack>
              ) : null}
              <Grid className="sm:grid-cols-2" gap="x4">
                {["first", "second"].map((field) => (
                  <VStack gap="x2" key={field}>
                    <Skeleton className={`w-24 ${styles.label}`} />
                    <Skeleton className="h-control-height-medium w-full" />
                    {pair === "contact" && field === "second" ? (
                      <LayoutSkeleton>
                        <Box className="px-dimension-0-5">
                          <p className="text-caption">{m.profile_form_email_description()}</p>
                        </Box>
                      </LayoutSkeleton>
                    ) : null}
                  </VStack>
                ))}
              </Grid>
            </Box>
          ))}
        </VStack>
        <HStack align="center" className="border-t border-border pt-dimension-5" justify="between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-control-height-small w-24" />
        </HStack>
      </VStack>
      <HStack
        className="border-t border-border bg-surface-subtle px-dimension-5 py-dimension-4"
        justify="end"
      >
        <Skeleton className="h-control-height-medium w-24" />
      </HStack>
    </Box>
  );
}

export function DashboardPanelSkeleton(props: { readonly activeSection: DashboardEditorSection }) {
  return (
    <Box aria-hidden="true" data-layout-skeleton="" inert>
      <DashboardPanelHeading section={props.activeSection} />
      <DashboardPanelPreview {...props} />
    </Box>
  );
}
