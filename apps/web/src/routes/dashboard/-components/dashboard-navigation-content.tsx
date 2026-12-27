import { Link, useRouter } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import {
  BriefcaseFilledIcon,
  AwardFilledIcon,
  CertificateFilledIcon,
  CodeIcon,
  FileTextFilledIcon,
  ChartBarFilledIcon,
  ChevronDownIcon,
  ExternalLinkFilledIcon,
  FolderFilledIcon,
  PlugConnectedIcon,
  SchoolFilledIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, Box, Menu, SideNavigation, Skeleton } from "@working-cv/design-system";
import type { MouseEvent, ReactNode } from "react";
import type { CvSection } from "~/components/cv-view";
import type { DashboardEditorSection, DashboardSection } from "./dashboard-sections";
import { getDashboardShellActions } from "./dashboard-shell-config";
import { ResumeSelector, type ResumeSelectorData } from "./resume-selector";

export interface DashboardAction {
  readonly label: string;
  readonly section: CvSection;
}

interface DashboardNavigationContentProps {
  readonly resumeSelector?: ResumeSelectorData;
  readonly onCreateResume: () => void;
  readonly actions?: readonly DashboardAction[];
  readonly activeSection: DashboardSection;
  readonly analyticsLabel: string;
  readonly connectionsLabel: string;
  readonly insightsHref: string;
  readonly insightsLabel: string;
  readonly mcpHref: string;
  readonly mcpLabel: string;
  readonly onAction: (section: DashboardEditorSection) => void;
  readonly onInsights?: () => void;
  readonly onMcp?: () => void;
  readonly onNavigate?: () => void;

  readonly sectionHref?: (section: CvSection) => string;
  readonly sectionsLabel: string;
}

function shouldHandleInApp(event: MouseEvent): boolean {
  return !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) && event.button === 0;
}

function usePreloadEditor() {
  const router = useRouter();
  return () => {
    if (router.state.location.pathname === routes.dashboard) return;
    void router.loadRouteChunk(router.routesById["/_workspace/dashboard"])?.catch(() => undefined);
  };
}

interface DashboardUserMenuProps {
  readonly avatarUrl?: string;
  readonly handle: string;
  readonly onNavigate?: () => void;
  readonly onSignOut: () => void;
  readonly signOutLabel: string;
}

const sectionIcons: Record<CvSection, ReactNode> = {
  certifications: <CertificateFilledIcon />,
  papers: <FileTextFilledIcon />,
  awards: <AwardFilledIcon />,
  educations: <SchoolFilledIcon />,
  positions: <BriefcaseFilledIcon />,
  profile: <UserFilledIcon />,
  projects: <FolderFilledIcon />,
  openSource: <CodeIcon />,
};

export function DashboardNavigationContent({
  resumeSelector,
  onCreateResume,
  actions,
  activeSection,
  analyticsLabel,
  connectionsLabel,
  insightsHref,
  insightsLabel,
  mcpHref,
  mcpLabel,
  onAction,
  onInsights,
  onMcp,
  onNavigate,
  sectionHref,
  sectionsLabel,
}: DashboardNavigationContentProps) {
  const preloadEditor = usePreloadEditor();
  return (
    <SideNavigation.Content>
      <SideNavigation.Group>
        <ResumeSelector data={resumeSelector} onCreate={onCreateResume} onNavigate={onNavigate} />
      </SideNavigation.Group>
      <SideNavigation.Group aria-busy={actions === undefined || undefined}>
        <SideNavigation.GroupLabel>{sectionsLabel}</SideNavigation.GroupLabel>
        {actions?.map((action) => (
          <SideNavigation.Item
            current={action.section === activeSection}
            data-telemetry-click={`dashboard.navigation.${action.section}`}
            key={action.section}
            onClick={(event) => {
              if (sectionHref && !shouldHandleInApp(event)) return;
              event.preventDefault();
              onAction(action.section);
              onNavigate?.();
            }}
            render={
              sectionHref ? (
                <a
                  aria-label={action.label}
                  href={sectionHref(action.section)}
                  onFocus={preloadEditor}
                  onPointerEnter={preloadEditor}
                />
              ) : undefined
            }
          >
            <SideNavigation.ItemPrefixIcon svg={sectionIcons[action.section]} />
            <SideNavigation.ItemLabel>{action.label}</SideNavigation.ItemLabel>
          </SideNavigation.Item>
        )) ??
          getDashboardShellActions().map(({ section }) => (
            <SideNavigation.Item aria-hidden="true" inert key={section} render={<div />}>
              <Skeleton className="size-component-icon-medium shrink-0" />
              <Skeleton className="ml-dimension-2 h-3 w-20 group-data-[side-navigation-state=collapsed]/side-navigation:hidden" />
            </SideNavigation.Item>
          ))}
      </SideNavigation.Group>
      <SideNavigation.Group>
        <SideNavigation.GroupLabel>{analyticsLabel}</SideNavigation.GroupLabel>
        <SideNavigation.Item
          current={activeSection === "insights"}
          onClick={(event) => {
            if (!onInsights || !shouldHandleInApp(event)) {
              onNavigate?.();
              return;
            }
            event.preventDefault();
            onInsights();
            onNavigate?.();
          }}
          render={
            <a
              aria-label={insightsLabel}
              data-telemetry-click="dashboard.insights"
              href={insightsHref}
            />
          }
        >
          <SideNavigation.ItemPrefixIcon svg={<ChartBarFilledIcon />} />
          <SideNavigation.ItemLabel>{insightsLabel}</SideNavigation.ItemLabel>
        </SideNavigation.Item>
      </SideNavigation.Group>
      <SideNavigation.Group>
        <SideNavigation.GroupLabel>{connectionsLabel}</SideNavigation.GroupLabel>
        <SideNavigation.Item
          current={activeSection === "mcp"}
          onClick={(event) => {
            if (!onMcp || !shouldHandleInApp(event)) {
              onNavigate?.();
              return;
            }
            event.preventDefault();
            onMcp();
            onNavigate?.();
          }}
          render={<a aria-label={mcpLabel} data-telemetry-click="dashboard.mcp" href={mcpHref} />}
        >
          <SideNavigation.ItemPrefixIcon svg={<PlugConnectedIcon />} />
          <SideNavigation.ItemLabel>{mcpLabel}</SideNavigation.ItemLabel>
        </SideNavigation.Item>
      </SideNavigation.Group>
    </SideNavigation.Content>
  );
}

interface DashboardNavigationFooterProps extends DashboardUserMenuProps {
  readonly profileHref?: string;
  readonly profileLabel: string;
  readonly activeSection: DashboardSection;
  readonly meLabel: string;
  readonly profileSettingsLabel: string;
}

export function DashboardNavigationFooter({
  profileHref,
  profileLabel,
  activeSection,
  meLabel,
  profileSettingsLabel,
  ...userMenuProps
}: DashboardNavigationFooterProps) {
  const preloadEditor = usePreloadEditor();
  return (
    <SideNavigation.Footer className="pb-[max(var(--dimension-2),env(safe-area-inset-bottom))]">
      {profileHref ? (
        <SideNavigation.Item
          onClick={userMenuProps.onNavigate}
          render={
            <a
              aria-label={profileLabel}
              data-telemetry-click="dashboard.public_resume"
              href={profileHref}
              rel="noopener noreferrer"
              target="_blank"
            />
          }
        >
          <SideNavigation.ItemPrefixIcon svg={<ExternalLinkFilledIcon />} />
          <SideNavigation.ItemLabel>{profileLabel}</SideNavigation.ItemLabel>
        </SideNavigation.Item>
      ) : null}
      <SideNavigation.Item
        current={activeSection === "me"}
        onClick={userMenuProps.onNavigate}
        render={<Link aria-label={meLabel} to={routes.me} />}
      >
        <SideNavigation.ItemPrefixIcon svg={<FileTextFilledIcon />} />
        <SideNavigation.ItemLabel>{meLabel}</SideNavigation.ItemLabel>
      </SideNavigation.Item>
      <SideNavigation.Item
        current={activeSection === "settings"}
        onClick={userMenuProps.onNavigate}
        render={
          <Link
            aria-label={profileSettingsLabel}
            onFocus={preloadEditor}
            onPointerEnter={preloadEditor}
            to={routes.dashboard}
            search={{ section: "settings" }}
          />
        }
      >
        <SideNavigation.ItemPrefixIcon svg={<UserFilledIcon />} />
        <SideNavigation.ItemLabel>{profileSettingsLabel}</SideNavigation.ItemLabel>
      </SideNavigation.Item>
      <DashboardUserMenu {...userMenuProps} />
    </SideNavigation.Footer>
  );
}

function DashboardUserMenu({
  avatarUrl,
  handle,
  onNavigate,
  onSignOut,
  signOutLabel,
}: DashboardUserMenuProps) {
  return (
    <Menu.Root>
      <Box className="min-w-0">
        <Menu.Trigger
          render={
            <button
              aria-label={handle}
              data-dashboard-account-menu-trigger=""
              className="group/account-menu flex min-h-control-height-xlarge w-full min-w-0 cursor-pointer items-center gap-dimension-2 overflow-hidden rounded-navigation-item px-dimension-2 text-left outline-none transition-[background-color,box-shadow,transform] duration-fast ease-easing-standard [@media(hover:hover)]:hover:bg-background-transparent-hover origin-(--transform-origin) motion-safe:active:scale-[0.99] active:bg-background-transparent-pressed data-[popup-open]:bg-background-transparent-selected focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:-mx-dimension-1 group-data-[side-navigation-state=collapsed]/side-navigation:size-control-height-xlarge group-data-[side-navigation-state=collapsed]/side-navigation:justify-center group-data-[side-navigation-state=collapsed]/side-navigation:px-0 select-none"
              title={handle}
              type="button"
            />
          }
        >
          <Avatar size="28">
            {avatarUrl ? <Avatar.Image alt={handle} src={avatarUrl} /> : null}
            <Avatar.Fallback>{handle.charAt(0).toUpperCase()}</Avatar.Fallback>
          </Avatar>
          <span className="flex min-w-0 flex-1 flex-col group-data-[side-navigation-state=collapsed]/side-navigation:hidden">
            <span className="truncate font-medium text-body-small text-foreground-neutral">
              @{handle}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="inline-flex size-component-icon-small shrink-0 items-center justify-center text-foreground-muted transition-transform duration-fast ease-easing-standard group-data-[popup-open]/account-menu:rotate-180 motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:hidden"
            data-account-menu-chevron=""
          >
            <ChevronDownIcon size={14} />
          </span>
        </Menu.Trigger>
        <Menu.Content
          align="start"
          className="w-[var(--anchor-width)] min-w-44"
          matchReferenceWidth
          side="top"
        >
          <Menu.Item
            onClick={() => {
              onNavigate?.();
              onSignOut();
            }}
          >
            {signOutLabel}
          </Menu.Item>
        </Menu.Content>
      </Box>
    </Menu.Root>
  );
}
