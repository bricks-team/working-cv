import {
  BriefcaseFilledIcon,
  ExternalLinkFilledIcon,
  FolderFilledIcon,
  PencilIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, cn, HStack, Menu, SideNavigation } from "@working-cv/design-system";
import { useState, type ReactNode } from "react";
import type { CvSection } from "~/components/cv-view";
import type { DashboardSection } from "./dashboard-sections";

export interface DashboardAction {
  readonly description: string;
  readonly label: string;
  readonly section: CvSection;
}

interface DashboardNavigationContentProps {
  readonly actions: readonly DashboardAction[];
  readonly activeSection: DashboardSection;
  readonly onAction: (section: DashboardSection) => void;
  readonly onNavigate?: () => void;
  readonly profileHref?: string;
  readonly profileLabel: string;
  readonly profileSettingsLabel: string;
  readonly sectionsLabel: string;
}

interface DashboardUserMenuProps {
  readonly avatarUrl?: string;
  readonly collapsed: boolean;
  readonly handle: string;
  readonly onNavigate?: () => void;
  readonly onProfileSettings: () => void;
  readonly onSignOut: () => void;
  readonly profileSettingsLabel: string;
  readonly signOutLabel: string;
}

const sectionIcons: Record<CvSection, ReactNode> = {
  positions: <BriefcaseFilledIcon />,
  profile: <UserFilledIcon />,
  projects: <FolderFilledIcon />,
};

export function DashboardNavigationContent({
  actions,
  activeSection,
  onAction,
  onNavigate,
  profileHref,
  profileLabel,
  profileSettingsLabel,
  sectionsLabel,
}: DashboardNavigationContentProps) {
  return (
    <>
      <SideNavigation.Content>
        <SideNavigation.Group>
          <SideNavigation.GroupLabel>{sectionsLabel}</SideNavigation.GroupLabel>
          {actions.map((action) => (
            <SideNavigation.Item
              current={action.section === activeSection}
              key={action.section}
              onClick={() => {
                onAction(action.section);
                onNavigate?.();
              }}
              title={action.description}
            >
              <SideNavigation.ItemPrefixIcon svg={sectionIcons[action.section]} />
              <SideNavigation.ItemLabel>{action.label}</SideNavigation.ItemLabel>
            </SideNavigation.Item>
          ))}
        </SideNavigation.Group>
      </SideNavigation.Content>

      <SideNavigation.Footer className="pb-[max(var(--dimension-2),env(safe-area-inset-bottom))]">
        {profileHref ? (
          <SideNavigation.Item
            onClick={onNavigate}
            render={
              <a
                aria-label={profileLabel}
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
          current={activeSection === "settings"}
          onClick={() => {
            onAction("settings");
            onNavigate?.();
          }}
        >
          <SideNavigation.ItemPrefixIcon svg={<PencilIcon />} />
          <SideNavigation.ItemLabel>{profileSettingsLabel}</SideNavigation.ItemLabel>
        </SideNavigation.Item>
      </SideNavigation.Footer>
    </>
  );
}

export function DashboardUserMenu({
  avatarUrl,
  collapsed,
  handle,
  onNavigate,
  onProfileSettings,
  onSignOut,
  profileSettingsLabel,
  signOutLabel,
}: DashboardUserMenuProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string>();
  const imageSrc = avatarUrl && avatarUrl !== failedAvatarUrl ? avatarUrl : undefined;

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <HStack
            aria-label={handle}
            as="button"
            align="center"
            className={cn(
              "h-control-height-medium w-full cursor-pointer justify-start overflow-hidden rounded-control-small px-2 text-left outline-none transition-[background-color,box-shadow,opacity,transform] duration-fast ease-easing-standard hover:bg-background-transparent-hover active:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none",
              collapsed && "pointer-events-none scale-95 opacity-0",
            )}
            aria-hidden={collapsed || undefined}
            inert={collapsed || undefined}
            gap="x3"
            type="button"
          >
            <span className="shrink-0">
              <Avatar size="32">
                {imageSrc ? (
                  <Avatar.Image
                    alt={handle}
                    onError={() => setFailedAvatarUrl(imageSrc)}
                    src={imageSrc}
                  />
                ) : null}
                <Avatar.Fallback>{handle.charAt(0).toUpperCase()}</Avatar.Fallback>
              </Avatar>
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate font-medium text-t4 leading-t4 text-foreground-neutral",
                collapsed && "hidden",
              )}
            >
              {handle}
            </span>
          </HStack>
        }
      />
      <Menu.Content matchReferenceWidth>
        <Menu.Item
          onClick={() => {
            onNavigate?.();
            onProfileSettings();
          }}
        >
          {profileSettingsLabel}
        </Menu.Item>
        <Menu.Item
          onClick={() => {
            onNavigate?.();
            onSignOut();
          }}
        >
          {signOutLabel}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}
