import {
  BriefcaseFilledIcon,
  ExternalLinkFilledIcon,
  FolderFilledIcon,
  SelectorIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, cn, HStack, IconButton, Menu, SideNavigation } from "@working-cv/design-system";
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
  readonly sectionsLabel: string;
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
  positions: <BriefcaseFilledIcon />,
  profile: <UserFilledIcon />,
  projects: <FolderFilledIcon />,
};

export function DashboardNavigationContent({
  actions,
  activeSection,
  onAction,
  onNavigate,
  sectionsLabel,
}: DashboardNavigationContentProps) {
  return (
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

export function DashboardUserMenu({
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
  const imageSrc = avatarUrl && avatarUrl !== failedAvatarUrl ? avatarUrl : undefined;

  return (
    <div className="flex min-w-0 items-center gap-dimension-1">
      <HStack
        aria-current={active ? "page" : undefined}
        aria-label={handle}
        as="button"
        align="center"
        className={cn(
          "h-control-height-medium min-w-0 flex-1 cursor-pointer justify-start overflow-hidden rounded-control-small px-0 text-left outline-none transition-[background-color,box-shadow] duration-fast ease-easing-standard [@media(hover:hover)]:hover:bg-background-transparent-hover active:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:justify-center group-data-[side-navigation-state=expanded]/side-navigation:px-0.5",
          active && "bg-background-transparent-selected",
        )}
        gap="x2"
        onClick={() => {
          onNavigate?.();
          onProfileSettings();
        }}
        title={profileSettingsLabel}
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
        <span className="min-w-0 flex-1 truncate font-medium text-t4 leading-t4 text-foreground-neutral group-data-[side-navigation-state=collapsed]/side-navigation:hidden">
          {handle}
        </span>
      </HStack>
      <Menu.Root>
        <Menu.Trigger
          render={
            <IconButton
              aria-label={signOutLabel}
              className="group-data-[side-navigation-state=collapsed]/side-navigation:hidden"
              icon={<SelectorIcon />}
            />
          }
        />
        <Menu.Content>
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
    </div>
  );
}
