import { WorkingCvWordmark } from "@working-cv/icon";
import { Box, cn, Flex, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";
import { match } from "ts-pattern";
import { DASHBOARD_SKELETON_PANEL } from "./dashboard-layout-measurement";
import { getDashboardShellActions } from "./dashboard-shell-config";
import {
  exploreVisibilityDescription,
  languageLabel,
  publicUrlDescription,
  visibilityDescription,
  visibilityLabel,
  type CvVisibility,
} from "./profile-settings-copy";
import type { LanguagePreference } from "~/lib/i18n/language-preference";
import type { DashboardEditorSection } from "./dashboard-sections";
import {
  ButtonSkeleton,
  CopyBlockSkeleton,
  EmptyListRowSkeleton,
  FieldControlSkeleton,
  ListItemRowSkeleton,
  PanelFooterSkeleton,
  PanelSection,
  PublicationRowSkeleton,
  SectionHeadingRowSkeleton,
  SideNavigationAccountSkeleton,
  SideNavigationGroupLabelSkeleton,
  SideNavigationItemSkeleton,
  TextareaFieldSkeleton,
  UsernameFieldSkeleton,
} from "./dashboard-skeleton-primitives";
import { m } from "~/paraglide/messages";

interface DashboardSkeletonProps {
  activeSection?: DashboardEditorSection;
  handle?: string;
  linkCount?: number;
  listItemCount?: number;
  loadingLabel: string;
  mobileEditorTitle?: string;
  preferredLocale?: LanguagePreference;
  /** Replaces the editor panel when the shell hosts something other than a CV section. */
  panel?: ReactNode;
  published?: boolean;
  sectionsLabel: string;
  visibility?: CvVisibility;
}

export function DashboardSkeleton({
  activeSection = "profile",
  handle,
  linkCount = 0,
  listItemCount = 3,
  loadingLabel,
  mobileEditorTitle,
  panel,
  preferredLocale = "auto",
  published = false,
  sectionsLabel,
  visibility = "private",
}: DashboardSkeletonProps) {
  const resolvedMobileEditorTitle =
    mobileEditorTitle ??
    getDashboardShellActions().find(({ section }) => section === activeSection)?.label ??
    m.dashboard_profile_settings();

  return (
    <Flex
      className="min-h-dvh w-full bg-background-layer text-foreground-neutral"
      data-dashboard-skeleton-section={activeSection}
    >
      <output aria-busy="true" aria-label={loadingLabel} className="sr-only">
        {loadingLabel}
      </output>
      <nav
        aria-label={sectionsLabel}
        className="sticky top-0 hidden h-dvh w-side-navigation-width-expanded shrink-0 flex-col overflow-x-hidden bg-background-side-navigation shadow-[inset_-1px_0_0_0_var(--stroke-neutral-muted)] md:flex"
      >
        <Box className="box-border min-h-dimension-13 shrink-0 p-2">
          <Flex align="center" className="h-control-height-medium overflow-hidden pr-12 pl-2">
            <WorkingCvWordmark className="relative top-px h-3 w-auto shrink-0" />
          </Flex>
          <Skeleton
            className="absolute top-dimension-1-5 right-2 size-control-height-medium"
            radius="8"
          />
        </Box>

        <VStack className="min-h-0 flex-1 overflow-y-auto px-2 pt-2 pb-6" gap="x2">
          <VStack gap="x1">
            <SideNavigationGroupLabelSkeleton label={sectionsLabel} />
            {getDashboardShellActions().map((action) => (
              <SideNavigationItemSkeleton key={action.section} label={action.label} />
            ))}
          </VStack>
          <VStack gap="x1">
            <SideNavigationGroupLabelSkeleton label={m.dashboard_analytics()} />
            <SideNavigationItemSkeleton label={m.dashboard_actions_insights()} />
          </VStack>
          <VStack gap="x1">
            <SideNavigationGroupLabelSkeleton label={m.dashboard_ai()} />
            <SideNavigationItemSkeleton label={m.dashboard_mcp()} />
          </VStack>
        </VStack>

        <VStack className="shrink-0 p-2" gap="x1">
          {published ? <SideNavigationItemSkeleton label={m.dashboard_view_public_cv()} /> : null}
          <SideNavigationAccountSkeleton
            captionLabel={m.dashboard_profile_settings()}
            handleLabel={handle ? `@${handle}` : undefined}
          />
        </VStack>
      </nav>

      <Box className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-border border-b bg-surface/95 px-global-gutter backdrop-blur md:hidden"
          data-dashboard-mobile-header=""
        >
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton className="aspect-square size-control-height-medium" radius="10" />
        </header>
        <Box
          className="min-w-0 flex-1 px-global-gutter py-4 lg:px-7 lg:py-6"
          data-dashboard-content=""
        >
          <Box className="mx-auto w-full max-w-4xl">
            <div
              aria-hidden="true"
              className="relative mb-dimension-3 px-dimension-1 font-semibold text-heading md:hidden"
            >
              <span className="invisible">{resolvedMobileEditorTitle}</span>
              <Skeleton className="absolute top-1/2 left-dimension-1 h-5 w-40 -translate-y-1/2" />
            </div>
            <Box {...{ [DASHBOARD_SKELETON_PANEL]: "" }}>
              {panel ?? (
                <DashboardPanelSkeleton
                  activeSection={activeSection}
                  linkCount={linkCount}
                  listItemCount={listItemCount}
                  preferredLocale={preferredLocale}
                  username={handle ?? ""}
                  visibility={visibility}
                />
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Flex>
  );
}

interface DashboardPanelSkeletonProps {
  readonly activeSection?: DashboardEditorSection;
  readonly linkCount?: number;
  readonly listItemCount?: number;
  readonly preferredLocale?: LanguagePreference;
  readonly username?: string;
  readonly visibility?: CvVisibility;
}

export function DashboardPanelSkeleton({
  activeSection = "profile",
  linkCount = 0,
  listItemCount = 3,
  preferredLocale = "auto",
  username = "",
  visibility = "private",
}: DashboardPanelSkeletonProps) {
  return match(activeSection)
    .with("settings", () => (
      <SettingsSkeleton
        preferredLocale={preferredLocale}
        username={username}
        visibility={visibility}
      />
    ))
    .with("profile", () => <ProfileSkeleton linkCount={linkCount} />)
    .with("certifications", "educations", "positions", "projects", (section) => (
      <ListSkeleton itemCount={listItemCount} section={section} />
    ))
    .exhaustive();
}

function ProfileSkeleton({ linkCount }: { readonly linkCount: number }) {
  const linkRowWidths = [
    { primary: "max-w-32", secondary: "max-w-28" },
    { primary: "max-w-40", secondary: "max-w-28" },
    { primary: "max-w-32", secondary: "max-w-24" },
  ] as const;

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <VStack className="p-dimension-5" gap="x5">
        <HStack align="center" gap="x3">
          <Skeleton className="size-dimension-10 shrink-0" radius="full" />
          <VStack className="min-w-0 flex-1" gap="x1">
            <Skeleton className="h-5 max-w-24" radius="8" />
            <Skeleton className="h-4 max-w-40" radius="8" />
          </VStack>
          <ButtonSkeleton
            className="translate-y-1"
            label={m.profile_form_avatar_choose()}
            size="small"
          />
        </HStack>

        <Box className="border-border border-t" />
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
          <Grid className="sm:grid-cols-2" gap="x4">
            <FieldControlSkeleton />
            <FieldControlSkeleton />
          </Grid>
        </VStack>

        <PanelSection>
          <VStack gap="x3">
            <SectionHeadingRowSkeleton actionLabel={m.profile_form_add_link()} />
            {linkCount > 0 ? (
              <VStack gap="x2">
                {Array.from({ length: Math.min(linkCount, 3) }, (_, item) => (
                  <HStack
                    align="center"
                    className="min-h-dimension-16 rounded-control px-dimension-2 py-dimension-2"
                    data-dashboard-link-row-skeleton=""
                    gap="x2"
                    key={item}
                  >
                    <Box className="flex size-control-height-small shrink-0 items-center justify-center">
                      <Skeleton className="size-dimension-4" radius="8" />
                    </Box>
                    <Box className="min-w-0 flex-1">
                      <Skeleton
                        className={cn("block h-5", linkRowWidths[item]?.primary ?? "max-w-32")}
                        radius="8"
                      />
                      <Skeleton
                        className={cn("block h-4", linkRowWidths[item]?.secondary ?? "max-w-28")}
                        radius="8"
                      />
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
                ))}
              </VStack>
            ) : null}
          </VStack>
        </PanelSection>
      </VStack>

      <PanelFooterSkeleton buttonLabel={m.profile_form_save_profile()} />
    </Box>
  );
}

function SettingsSectionSkeleton({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: string;
}) {
  return (
    <Box>
      <Box aria-hidden="true" className="relative px-dimension-1 pb-dimension-2">
        <p className="invisible font-medium text-label">{title}</p>
        <Skeleton
          className="absolute top-0 left-dimension-1 h-[calc(var(--font-size-label)*var(--line-height-normal))] max-w-24 w-full"
          radius="8"
        />
      </Box>
      <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
        <VStack className="p-dimension-5" gap="x5">
          {children}
        </VStack>
      </Box>
    </Box>
  );
}

function SettingsSkeleton({
  preferredLocale,
  username,
  visibility,
}: {
  readonly preferredLocale: LanguagePreference;
  readonly username: string;
  readonly visibility: CvVisibility;
}) {
  return (
    <VStack gap="x6">
      <SettingsSectionSkeleton title={m.profile_form_section_publishing()}>
        <SettingsRowSkeleton>
          <UsernameFieldSkeleton
            description={publicUrlDescription(username || "username", visibility)}
            label={m.profile_form_username()}
            saveLabel={m.profile_form_save_username()}
          />
        </SettingsRowSkeleton>
        <Box className="border-border border-t" />
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={visibilityDescription(visibility)}
              title={m.profile_form_visibility()}
            />
            <ButtonSkeleton label={visibilityLabel(visibility)} suffix />
          </Flex>
        </SettingsRowSkeleton>
        <Box className="border-border border-t" />
        <SettingsRowSkeleton>
          <CopyBlockSkeleton
            description={m.profile_form_share_link_description()}
            title={m.profile_form_share_link()}
          />
        </SettingsRowSkeleton>
        <SettingsRowSkeleton className="-mt-dimension-2">
          <HStack gap="x2">
            <Skeleton className="h-control-height-medium w-full" radius="10" />
            <ButtonSkeleton label={m.profile_form_share_link_copy()} />
            <ButtonSkeleton label={m.profile_form_share_link_rotate()} />
          </HStack>
        </SettingsRowSkeleton>
        <Box className="border-border border-t" />
        <SettingsRowSkeleton>
          <PublicationRowSkeleton
            description={exploreVisibilityDescription(visibility)}
            title={m.profile_form_explore_visibility()}
          />
        </SettingsRowSkeleton>
      </SettingsSectionSkeleton>

      <SettingsSectionSkeleton title={m.profile_form_section_import()}>
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_resume_import_description()}
              title={m.profile_form_resume_import_title()}
            />
            <ButtonSkeleton label={m.profile_form_resume_import_action()} />
          </Flex>
        </SettingsRowSkeleton>
        <Box className="border-border border-t" />
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_github_description()}
              title={m.profile_form_github_title()}
            />
            <ButtonSkeleton label={m.profile_form_github_action()} />
          </Flex>
        </SettingsRowSkeleton>
      </SettingsSectionSkeleton>

      <SettingsSectionSkeleton title={m.profile_form_section_export()}>
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_export_pdf_description()}
              title={m.profile_form_export_pdf()}
            />
            <ButtonSkeleton label={m.profile_form_export_pdf_action()} />
          </Flex>
        </SettingsRowSkeleton>
        <Box className="border-border border-t" />
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_export_data_description()}
              title={m.profile_form_export_data()}
            />
            <ButtonSkeleton label={m.profile_form_export_data_action()} />
          </Flex>
        </SettingsRowSkeleton>
      </SettingsSectionSkeleton>

      <SettingsSectionSkeleton title={m.profile_form_section_preferences()}>
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_language_description()}
              title={m.profile_form_language()}
            />
            <ButtonSkeleton label={languageLabel(preferredLocale)} suffix />
          </Flex>
        </SettingsRowSkeleton>
      </SettingsSectionSkeleton>

      <SettingsSectionSkeleton title={m.profile_form_section_account()}>
        <SettingsRowSkeleton>
          <Flex align="center" gap="x3" justify="between" wrap="wrap">
            <CopyBlockSkeleton
              description={m.profile_form_delete_account_description()}
              title={m.profile_form_delete_account()}
            />
            <ButtonSkeleton label={m.profile_form_delete_account_action()} />
          </Flex>
        </SettingsRowSkeleton>
      </SettingsSectionSkeleton>
    </VStack>
  );
}

function SettingsRowSkeleton({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <Box className={className} data-dashboard-settings-row-skeleton="">
      {children}
    </Box>
  );
}

function ListSkeleton({
  itemCount,
  section,
}: {
  readonly itemCount: number;
  readonly section: "certifications" | "educations" | "positions" | "projects";
}) {
  const addLabel = match(section)
    .with("certifications", () => m.dashboard_add_certification())
    .with("educations", () => m.dashboard_add_education())
    .with("positions", () => m.dashboard_add_position())
    .with("projects", () => m.dashboard_add_project())
    .exhaustive();
  const rowWidths = [
    { primaryClassName: "max-w-40", secondaryClassName: "max-w-32" },
    { primaryClassName: "max-w-32", secondaryClassName: "max-w-28" },
    { primaryClassName: "max-w-36", secondaryClassName: "max-w-24" },
  ] as const;
  const emptyLabel = match(section)
    .with("certifications", () => m.cv_empty_certifications())
    .with("educations", () => m.cv_empty_education())
    .with("positions", () => m.cv_empty_experience())
    .with("projects", () => m.cv_empty_projects())
    .exhaustive();
  const metadataClassName = section === "certifications" ? "max-w-24" : "max-w-28 sm:text-right";
  const skeletonItemCount = itemCount;

  return (
    <VStack gap="x3">
      {section === "positions" ? (
        <VStack
          className="rounded-container border border-border bg-background-layer-elevated p-dimension-5"
          gap="x3"
        >
          <HStack align="start" gap="x4" justify="between">
            <CopyBlockSkeleton
              description={m.profile_form_experience_timeline_description()}
              descriptionClassName="max-w-72"
              title={m.profile_form_experience_timeline()}
              titleClassName="max-w-28"
            />
            <Skeleton className="h-6 w-[38px]" radius="full" />
          </HStack>
          <ButtonSkeleton label={m.profile_form_experience_timeline_preview()} size="small" />
        </VStack>
      ) : null}
      <HStack justify="end">
        <ButtonSkeleton label={addLabel} prefix size="small" />
      </HStack>

      <Box
        className={
          skeletonItemCount > 0
            ? "min-w-0"
            : "h-[calc(var(--dimension-16)+var(--dimension-8))] overflow-hidden rounded-container border border-border bg-background-layer-elevated px-dimension-3 py-dimension-3 sm:h-dimension-16 sm:rounded-control sm:px-dimension-2 sm:py-dimension-2"
        }
        data-dashboard-list-card=""
      >
        <VStack className={skeletonItemCount > 0 ? undefined : "h-full"} gap="x3">
          <VStack gap="x2">
            {skeletonItemCount > 0 ? (
              Array.from({ length: skeletonItemCount }, (_, item) => (
                <ListItemRowSkeleton
                  key={item}
                  metadataClassName={metadataClassName}
                  primaryClassName={
                    rowWidths[item % rowWidths.length]?.primaryClassName ?? "max-w-32"
                  }
                  secondaryClassName={
                    rowWidths[item % rowWidths.length]?.secondaryClassName ?? "max-w-28"
                  }
                />
              ))
            ) : (
              <EmptyListRowSkeleton label={emptyLabel} />
            )}
          </VStack>
        </VStack>
      </Box>
    </VStack>
  );
}

/**
 * Mirrors the loaded insights panel markup so the pending frame keeps the same
 * geometry. Copy is rendered invisibly to size each block from real text.
 */
export function InsightsPanelSkeleton({
  columns,
  details,
  emptyLabel,
  heading,
  ranges,
}: {
  readonly columns: readonly string[];
  readonly details: readonly string[];
  readonly emptyLabel: string;
  readonly heading: string;
  readonly ranges: readonly string[];
}) {
  return (
    <Box
      aria-hidden="true"
      className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
      data-insights-panel-skeleton=""
    >
      <Flex
        align="start"
        className="flex-col gap-dimension-3 border-border border-b px-dimension-5 py-dimension-4 md:flex-row md:items-center md:justify-between"
      >
        <Box className="min-w-0">
          <Flex align="center" gap="x1">
            <Box className="relative">
              <p className="invisible font-medium text-label">{heading}</p>
              <Skeleton className="absolute inset-0" radius="8" />
            </Box>
            <Skeleton className="size-dimension-7 shrink-0" radius="full" />
          </Flex>
        </Box>
        <Flex className="w-full flex-wrap gap-between-chips md:w-auto md:justify-end">
          {ranges.map((range) => (
            <Box
              className="relative inline-flex min-h-dimension-9 min-w-dimension-12 items-center justify-center px-dimension-3-5"
              key={range}
            >
              <span className="invisible text-body-small font-medium">{range}</span>
              <Skeleton className="absolute inset-0" radius="full" />
            </Box>
          ))}
        </Flex>
      </Flex>
      <Box className="p-dimension-5">
        <Flex className="flex-col gap-3 sm:flex-row" gap="x3">
          {[0, 1, 2].map((card) => (
            <Box
              className="flex-1 rounded-container border border-border bg-background p-4"
              data-insights-summary-card=""
              key={card}
            >
              <Skeleton className="block h-5 w-2/5 max-w-32" radius="8" />
              <Skeleton className="mt-1 block h-8 w-1/4 max-w-20" radius="8" />
            </Box>
          ))}
        </Flex>
        <Box
          as="dl"
          className="mt-dimension-3 overflow-hidden rounded-container border border-border bg-background sm:grid sm:grid-cols-3"
          data-insights-details=""
        >
          {details.map((detail, index) => (
            <Box
              className="border-border border-t px-4 py-3 first:border-t-0 sm:border-t-0 sm:border-s sm:first:border-s-0"
              data-insights-detail-metric=""
              key={detail}
            >
              <Box className="relative">
                <span className="invisible block text-body-small">{detail}</span>
                <Skeleton className="absolute inset-0" radius="8" />
              </Box>
              <Box className="relative mt-dimension-1">
                <span className="invisible block font-semibold text-label">0.0</span>
                <Skeleton className="absolute inset-0" radius="8" />
              </Box>
              {index === details.length - 1 ? (
                <Box className="relative mt-dimension-0-5">
                  <span className="invisible block text-caption">0 views</span>
                  <Skeleton className="absolute inset-0" radius="8" />
                </Box>
              ) : null}
            </Box>
          ))}
        </Box>
        <Skeleton className="mt-4 block h-40 w-full" radius="16" />
        <Box as="table" className="mt-6 w-full table-fixed text-sm">
          <colgroup>
            <col className="w-[40%]" />
            <col className="w-[30%] sm:w-[20%]" />
            <col className="w-[30%] sm:w-[20%]" />
            <col className="hidden sm:table-column sm:w-[20%]" />
          </colgroup>
          <thead>
            <tr className="border-border border-b">
              {columns.map((column, index) => (
                <th
                  className={cn(
                    "py-2 font-medium",
                    index === 0 && "pe-dimension-3 text-start",
                    index > 0 && index < columns.length - 1 && "px-dimension-2 text-end",
                    index === columns.length - 1 && "hidden ps-dimension-2 text-end sm:table-cell",
                  )}
                  key={column}
                  scope="col"
                >
                  <Box className="relative inline-block">
                    <span className="invisible">{column}</span>
                    <Skeleton className="absolute inset-0" radius="8" />
                  </Box>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-4" colSpan={columns.length}>
                <Box className="relative inline-block align-top">
                  <span className="invisible">{emptyLabel}</span>
                  <Skeleton className="absolute inset-0" radius="8" />
                </Box>
              </td>
            </tr>
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}
