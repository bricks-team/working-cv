import {
  BriefcaseFilledIcon,
  AwardFilledIcon,
  ChartBarFilledIcon,
  ChevronDownIcon,
  ExternalLinkFilledIcon,
  FolderFilledIcon,
  PlugConnectedIcon,
  SchoolFilledIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, Box, cn, Menu, SideNavigation } from "@working-cv/design-system";
import { useState, type MouseEvent, type ReactNode } from "react";
import type { CvSection } from "~/components/cv-view";
import type { DashboardEditorSection, DashboardSection } from "./dashboard-sections";

export interface DashboardAction {
  readonly description: string;
  readonly label: string;
  readonly section: CvSection;
}

interface DashboardNavigationContentProps {
  readonly actions: readonly DashboardAction[];
  readonly activeSection: DashboardSection;
  readonly analyticsLabel: string;
  readonly aiLabel: string;
  readonly insightsHref: string;
  readonly insightsLabel: string;
  readonly mcpHref: string;
  readonly mcpLabel: string;
  readonly onAction: (section: DashboardEditorSection) => void;
  readonly onInsights?: () => void;
  readonly onMcp?: () => void;
  readonly onNavigate?: () => void;
  /** Set when the sidebar is shown outside the editor, where a section needs a real link. */
  readonly sectionHref?: (section: CvSection) => string;
  readonly sectionsLabel: string;
}

/**
 * Sidebar entries stay real anchors so they keep href semantics, but a plain
 * left click is handed to the router instead of reloading the whole document.
 */
function shouldHandleInApp(event: MouseEvent): boolean {
  return !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) && event.button === 0;
}

interface DashboardUserMenuProps {
  readonly active: boolean;
  readonly avatarUrl?: string;
  readonly handle: string;
  readonly onNavigate?: () => void;
  readonly onProfileSettings: () => void;
  readonly onSignOut: () => void;
  readonly profileSettingsLabel: string;
  readonly signOutLabel: string;
}

const sectionIcons: Record<CvSection, ReactNode> = {
  certifications: <AwardFilledIcon />,
  educations: <SchoolFilledIcon />,
  positions: <BriefcaseFilledIcon />,
  profile: <UserFilledIcon />,
  projects: <FolderFilledIcon />,
};

export function DashboardNavigationContent({
  actions,
  activeSection,
  analyticsLabel,
  aiLabel,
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
  return (
    <SideNavigation.Content>
      <SideNavigation.Group>
        <SideNavigation.GroupLabel>{sectionsLabel}</SideNavigation.GroupLabel>
        {actions.map((action) => (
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
                <a aria-label={action.label} href={sectionHref(action.section)} />
              ) : undefined
            }
            title={action.description}
          >
            <SideNavigation.ItemPrefixIcon svg={sectionIcons[action.section]} />
            <SideNavigation.ItemLabel>{action.label}</SideNavigation.ItemLabel>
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
        <SideNavigation.GroupLabel>{aiLabel}</SideNavigation.GroupLabel>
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
}

export function DashboardNavigationFooter({
  profileHref,
  profileLabel,
  ...userMenuProps
}: DashboardNavigationFooterProps) {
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
      <DashboardUserMenu {...userMenuProps} />
    </SideNavigation.Footer>
  );
}

function DashboardUserMenu({
  active,
  avatarUrl,
  handle,
  onNavigate,
  onProfileSettings,
  onSignOut,
  profileSettingsLabel,
  signOutLabel,
}: DashboardUserMenuProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(false);
  const imageSrc = avatarUrl && avatarUrl !== failedAvatarUrl ? avatarUrl : undefined;

  return (
    <Menu.Root onOpenChange={setMenuOpen} open={menuOpen}>
      <Box className="min-w-0">
        <Menu.Trigger
          render={
            <button
              aria-current={active ? "page" : undefined}
              aria-label={handle}
              data-dashboard-account-menu-trigger=""
              className={cn(
                "flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-dimension-2 overflow-hidden rounded-control-small px-dimension-1-5 text-left outline-none transition-[background-color,box-shadow,transform] duration-fast ease-easing-standard [@media(hover:hover)]:hover:bg-background-transparent-hover active:scale-[0.99] active:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:-mx-dimension-1 group-data-[side-navigation-state=collapsed]/side-navigation:size-11 group-data-[side-navigation-state=collapsed]/side-navigation:justify-center group-data-[side-navigation-state=collapsed]/side-navigation:px-0",
                (active || menuOpen) && "bg-background-transparent-selected",
              )}
              title={profileSettingsLabel}
              type="button"
            />
          }
        >
          <Avatar className="shrink-0" size="32">
            {imageSrc ? (
              <Avatar.Image
                alt={handle}
                onError={() => setFailedAvatarUrl(imageSrc)}
                src={imageSrc}
              />
            ) : null}
            <Avatar.Fallback>{handle.charAt(0).toUpperCase()}</Avatar.Fallback>
          </Avatar>
          <span className="flex min-w-0 flex-1 flex-col group-data-[side-navigation-state=collapsed]/side-navigation:hidden">
            <span className="truncate font-medium text-body-small text-foreground-neutral leading-5">
              @{handle}
            </span>
            <span className="truncate text-caption text-foreground-muted leading-4">
              {profileSettingsLabel}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-component-icon-small shrink-0 items-center justify-center text-foreground-muted transition-transform duration-fast ease-easing-standard motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:hidden",
              menuOpen && "rotate-180",
            )}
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
              onProfileSettings();
            }}
            prefix={<UserFilledIcon />}
          >
            {profileSettingsLabel}
          </Menu.Item>
          <Menu.Separator />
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
