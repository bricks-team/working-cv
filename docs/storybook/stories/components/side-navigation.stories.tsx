import {
  BriefcaseFilledIcon,
  FolderFilledIcon,
  PanelLeftIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, Box, Menu, SideNavigation } from "@working-cv/design-system";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";

function AccountMenu({ collapsed }: { collapsed: boolean }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <button
            aria-label="account"
            className="flex w-full items-center gap-3 rounded-control bg-transparent p-2 text-left outline-none transition-colors hover:bg-background-transparent-hover"
            type="button"
          />
        }
      >
        <Avatar className="shrink-0" size="36">
          <Avatar.Fallback>W</Avatar.Fallback>
        </Avatar>
        {!collapsed && (
          <span className="text-t4 leading-t4 text-foreground-neutral">working.cv</span>
        )}
      </Menu.Trigger>
      <Menu.Content align="start" side="right" sideOffset={4}>
        <Menu.Item>Profile</Menu.Item>
        <Menu.Item>Settings</Menu.Item>
        <Menu.Separator />
        <Menu.Item>Logout</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

const meta: Meta<typeof SideNavigation.Root> = {
  component: SideNavigation.Root,
  decorators: [
    (Story) => (
      <Box className="h-[600px]">
        <Story />
      </Box>
    ),
  ],
  title: "Components/SideNavigation",
};

export default meta;
type Story = StoryObj<typeof SideNavigation.Root>;

function SideNavItems() {
  return (
    <SideNavigation.Content>
      <SideNavigation.Item current>
        <SideNavigation.ItemPrefixIcon svg={<BriefcaseFilledIcon />} />
        <SideNavigation.ItemLabel>Experience</SideNavigation.ItemLabel>
      </SideNavigation.Item>
      <SideNavigation.Item>
        <SideNavigation.ItemPrefixIcon svg={<FolderFilledIcon />} />
        <SideNavigation.ItemLabel>Projects</SideNavigation.ItemLabel>
      </SideNavigation.Item>
      <SideNavigation.Item>
        <SideNavigation.ItemPrefixIcon svg={<UserFilledIcon />} />
        <SideNavigation.ItemLabel>Profile</SideNavigation.ItemLabel>
      </SideNavigation.Item>
    </SideNavigation.Content>
  );
}

export const Default: Story = {
  render: () => (
    <SideNavigation.Provider>
      <SideNavigation.Root aria-label="Main" className="h-full w-60">
        <SideNavigation.Header>
          <SideNavigation.Trigger aria-label="Toggle">
            <PanelLeftIcon />
          </SideNavigation.Trigger>
        </SideNavigation.Header>
        <SideNavItems />
        <SideNavigation.Footer>
          <AccountMenu collapsed={false} />
        </SideNavigation.Footer>
      </SideNavigation.Root>
    </SideNavigation.Provider>
  ),
};

export const Collapsed: Story = {
  render: () => (
    <SideNavigation.Provider collapsed>
      <SideNavigation.Root aria-label="Main" className="h-[calc(100vh-2rem)]">
        <SideNavigation.Header>
          <SideNavigation.Trigger aria-label="Toggle">
            <PanelLeftIcon />
          </SideNavigation.Trigger>
        </SideNavigation.Header>
        <SideNavigation.Content>
          <SideNavigation.Item current>
            <SideNavigation.ItemPrefixIcon svg={<BriefcaseFilledIcon />} />
          </SideNavigation.Item>
          <SideNavigation.Item>
            <SideNavigation.ItemPrefixIcon svg={<FolderFilledIcon />} />
          </SideNavigation.Item>
          <SideNavigation.Item>
            <SideNavigation.ItemPrefixIcon svg={<UserFilledIcon />} />
          </SideNavigation.Item>
        </SideNavigation.Content>
        <SideNavigation.Footer>
          <AccountMenu collapsed />
        </SideNavigation.Footer>
      </SideNavigation.Root>
    </SideNavigation.Provider>
  ),
};

export const Collapsible: Story = {
  render: function CollapsibleStory() {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <SideNavigation.Provider collapsed={collapsed} onCollapsedChange={setCollapsed}>
        <SideNavigation.Root
          aria-label="Main"
          className="h-[calc(100vh-480px)] w-auto outline-none"
        >
          <SideNavigation.Header>
            <SideNavigation.Trigger aria-label="Toggle" className={collapsed ? "px-2" : ""}>
              <PanelLeftIcon />
            </SideNavigation.Trigger>
          </SideNavigation.Header>
          <SideNavItems />
          <SideNavigation.Footer>
            <AccountMenu collapsed={collapsed} />
          </SideNavigation.Footer>
        </SideNavigation.Root>
      </SideNavigation.Provider>
    );
  },
};
