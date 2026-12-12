import { useRouterState } from "@tanstack/react-router";
import { cvSectionIds } from "@working-cv/cv-document";
import {
  Box,
  Button,
  ChipTab,
  Field,
  Flex,
  Grid,
  HStack,
  Skeleton,
  Switch,
  Textarea,
  VStack,
} from "@working-cv/design-system";
import { PlusIcon, SelectorIcon } from "@working-cv/icon";
import {
  SectionDivider,
  SettingsRow,
  SettingsSection,
  settingsActionClassName,
} from "./settings-layout";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { m } from "~/paraglide/messages";
import { DashboardPanelHeading } from "./dashboard-panel-heading";
import {
  exploreVisibilityDescription,
  languageLabel,
  publicUrlDescription,
  visibilityDescription,
  visibilityLabel,
} from "./profile-settings-copy";
import { ThemeSettings } from "./theme-settings";
import { resolveSettingsTab, SettingsTabList, type SettingsTab } from "./settings-tabs";
import { getDashboardSectionLabels } from "./dashboard-shell-config";
import type { DashboardEditorSection } from "./dashboard-sections";

import styles from "./dashboard-skeleton.module.css";
import { dashboardEmptyListClassName } from "./dashboard-layout-measurement";

const profileFieldPairs = ["identity", "contact", "location"];

function SettingsRowSkeleton({
  title,
  description,
  action,
  variant,
}: {
  title: string;
  description: string;
  action?: string;
  variant?: "select";
}) {
  return (
    <SettingsRow title={title} description={description}>
      {action ? (
        <Button
          disabled
          variant="outline"
          className={settingsActionClassName}
          weight={variant === "select" ? "regular" : "medium"}
          suffix={variant === "select" ? <SelectorIcon /> : undefined}
        >
          {action}
        </Button>
      ) : (
        <Skeleton className="h-6 w-9.5" radius="full" />
      )}
    </SettingsRow>
  );
}

function SettingsPanelSkeleton({ tab }: { readonly tab: SettingsTab }) {
  const labels = getDashboardSectionLabels();
  return (
    <LayoutSkeleton>
      <ChipTab.Root value={tab} size="large">
        <SettingsTabList />
        <VStack data-settings-skeleton-content="" gap="x6">
          {tab === "layout" ? (
            <SettingsSection title={m.cv_section_layout()}>
              <VStack gap="x3">
                <p className="text-body-small">{m.cv_section_layout_description()}</p>
                <ol className="divide-y divide-border">
                  {cvSectionIds.map((id) => (
                    <li className="flex items-center gap-dimension-2 py-dimension-2" key={id}>
                      <Skeleton className="size-control-height-small shrink-0" />
                      <span className="min-w-0 text-label font-medium wrap-anywhere">
                        {labels[id]}
                      </span>
                      <Skeleton className="ml-auto h-6 w-9.5 shrink-0" radius="full" />
                    </li>
                  ))}
                </ol>
                <Button className="self-start" disabled>
                  {m.cv_section_layout_save()}
                </Button>
              </VStack>
            </SettingsSection>
          ) : null}
          {tab === "theme" ? (
            <SettingsSection title={m.profile_form_theme_settings()}>
              <Box className={styles.theme}>
                <ThemeSettings
                  appearance={defaultCvAppearance}
                  disabled
                  onChange={() => Promise.resolve(false)}
                  saving={false}
                />
              </Box>
            </SettingsSection>
          ) : null}
          {tab === "visibility" ? (
            <SettingsSection title={m.profile_form_section_publishing()}>
              <VStack gap="x2">
                <p className="text-body-small font-medium">{m.profile_form_username()}</p>
                <Flex className="flex-col @min-[26rem]:flex-row @min-[26rem]:items-center" gap="x2">
                  <Skeleton className="h-control-height-medium w-full" />
                  <Button disabled variant="outline">
                    {m.profile_form_save_username()}
                  </Button>
                </Flex>
                <p className="text-caption wrap-anywhere">
                  {publicUrlDescription("username", "private")}
                </p>
              </VStack>
              <SectionDivider />
              <SettingsRowSkeleton
                title={m.publication_source_title()}
                description={m.publication_source_description()}
                action={m.workspace_resume_default()}
                variant="select"
              />
              <SectionDivider />
              <SettingsRowSkeleton
                title={m.profile_form_visibility()}
                description={visibilityDescription("private")}
                action={visibilityLabel("private")}
                variant="select"
              />
              <SectionDivider />
              <VStack className="min-w-0 wrap-anywhere" gap="x3">
                <Box>
                  <p className="text-label font-medium">{m.profile_form_share_link()}</p>
                  <p className="mt-dimension-1 text-body-small">
                    {m.profile_form_share_link_description()}
                  </p>
                </Box>
                <Flex className="flex-col @min-[26rem]:flex-row @min-[26rem]:items-center" gap="x2">
                  <Skeleton className="h-control-height-medium w-full" />
                  <Button disabled variant="outline">
                    {m.profile_form_share_link_copy()}
                  </Button>
                </Flex>
              </VStack>
              <SectionDivider />
              <SettingsRowSkeleton
                title={m.profile_form_explore_visibility()}
                description={exploreVisibilityDescription("private")}
              />
            </SettingsSection>
          ) : null}
          {tab === "data" ? (
            <>
              <SettingsSection title={m.profile_form_section_import()}>
                <SettingsRowSkeleton
                  title={m.profile_form_resume_import_title()}
                  description={m.profile_form_resume_import_description()}
                  action={m.profile_form_resume_import_action()}
                />
                <SectionDivider />
                <SettingsRowSkeleton
                  title={m.profile_form_github_title()}
                  description={m.profile_form_github_description()}
                  action={m.profile_form_github_action()}
                />
              </SettingsSection>
              <SettingsSection title={m.profile_form_section_export()}>
                <SettingsRowSkeleton
                  title={m.profile_form_export_pdf()}
                  description={m.profile_form_export_pdf_description()}
                  action={m.profile_form_export_pdf_action()}
                />
              </SettingsSection>
            </>
          ) : null}
          {tab === "account" ? (
            <>
              <SettingsSection title={m.profile_form_section_preferences()}>
                <SettingsRowSkeleton
                  title={m.profile_form_language()}
                  description={m.profile_form_language_description()}
                  action={languageLabel("auto")}
                  variant="select"
                />
              </SettingsSection>
              <SettingsSection title={m.profile_form_section_account()}>
                <SettingsRowSkeleton
                  title={m.profile_form_export_data()}
                  description={m.profile_form_export_data_description()}
                  action={m.profile_form_export_data_action()}
                />
                <SectionDivider />
                <SettingsRowSkeleton
                  title={m.profile_form_delete_account()}
                  description={m.profile_form_delete_account_description()}
                  action={m.profile_form_delete_account_action()}
                />
              </SettingsSection>
            </>
          ) : null}
        </VStack>
      </ChipTab.Root>
    </LayoutSkeleton>
  );
}

function DashboardPanelPreview({
  activeSection,
  settingsTab,
}: {
  readonly activeSection: DashboardEditorSection;
  readonly settingsTab: SettingsTab;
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
                  <p className="mt-dimension-1 text-body-small text-foreground-muted break-keep wrap-anywhere">
                    {m.profile_form_experience_timeline_description()}
                  </p>
                </Box>
                <Switch disabled aria-label={m.profile_form_experience_timeline()} />
              </HStack>
              <Button
                className="-ml-dimension-2-5 self-start border-0"
                size="small"
                variant="ghost"
                disabled
              >
                {m.profile_form_experience_timeline_preview()}
              </Button>
            </VStack>
          </LayoutSkeleton>
        ) : null}
        <Flex justify="end">
          <LayoutSkeleton>
            <Button disabled prefix={<PlusIcon />} size="small" variant="outline">
              <Button.Label>
                {{
                  positions: m.dashboard_add_position,
                  educations: m.dashboard_add_education,
                  projects: m.dashboard_add_project,
                  openSource: m.cv_add_open_source,
                  papers: m.dashboard_add_paper,
                  awards: m.award_form_add,
                  certifications: m.dashboard_add_certification,
                }[activeSection]()}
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

  if (activeSection === "settings") return <SettingsPanelSkeleton tab={settingsTab} />;

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <VStack className="p-dimension-5" gap="x5">
        <LayoutSkeleton>
          <HStack align="center" gap="x3" wrap="wrap">
            <HStack align="center" className="min-w-0 flex-auto" gap="x3">
              <Skeleton className="size-dimension-10 shrink-0" radius="full" />
              <VStack className="min-w-0 flex-1" gap="x1">
                <span className="font-medium text-body-small leading-5">
                  {m.profile_form_avatar()}
                </span>
                <span className="text-caption leading-4">
                  {m.profile_form_avatar_description()}
                </span>
              </VStack>
            </HStack>
            <Button className="ml-auto" disabled size="small" variant="outline">
              {m.profile_form_avatar_choose()}
            </Button>
          </HStack>
        </LayoutSkeleton>
        <Box className="border-t border-border" />
        <VStack gap="x4">
          {profileFieldPairs.map((pair) => (
            <Box key={pair}>
              {pair === "contact" ? (
                <LayoutSkeleton>
                  <Field.Root className="mb-dimension-4">
                    <Field.Label>{m.profile_form_bio()}</Field.Label>
                    <Textarea disabled rows={3} stretch />
                  </Field.Root>
                </LayoutSkeleton>
              ) : null}
              <Grid className="sm:grid-cols-2" gap="x4">
                {["first", "second"].map((field) => (
                  <VStack gap="x2" key={field}>
                    <Skeleton className="h-[1lh] w-24 max-w-full text-body-small" />
                    <Skeleton className="h-control-height-medium w-full" />
                    {pair === "contact" && field === "second" ? (
                      <LayoutSkeleton>
                        <p className="text-caption wrap-anywhere">
                          {m.profile_form_email_description()}
                        </p>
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
  const settingsTab = useRouterState({
    select: (state) => resolveSettingsTab(state.location.search.tab),
  });
  return (
    <Box aria-hidden="true" data-layout-skeleton="" inert>
      <DashboardPanelHeading section={props.activeSection} />
      <DashboardPanelPreview {...props} settingsTab={settingsTab} />
    </Box>
  );
}
