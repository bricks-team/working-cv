import {
  BriefcaseFilledIcon,
  FolderFilledIcon,
  PanelLeftIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import { Avatar, Box, Menu, SideNavigation } from "@working-cv/design-system";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";

function AccountMenu() {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <button
            aria-label="working.cv account"
            className="flex w-full cursor-pointer items-center gap-3 rounded-control bg-transparent p-2 text-left outline-none transition-colors hover:bg-background-transparent-hover select-none"
            type="button"
          />
        }
      >
        <Avatar className="shrink-0" size="36">
          <Avatar.Fallback>W</Avatar.Fallback>
        </Avatar>
        <span className="text-body-small text-foreground-neutral group-data-[side-navigation-state=collapsed]/side-navigation:hidden">
          working.cv
        </span>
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
  args: { "aria-label": "Main" },
  component: SideNavigation.Root,
  decorators: [
    (Story) => (
      <Box className="h-150">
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
  render: (args) => (
    <SideNavigation.Provider>
      <SideNavigation.Root {...args}>
        <SideNavigation.Header>
          <SideNavigation.Trigger aria-label="Toggle navigation">
            <PanelLeftIcon />
          </SideNavigation.Trigger>
        </SideNavigation.Header>
        <SideNavItems />
        <SideNavigation.Footer>
          <AccountMenu />
        </SideNavigation.Footer>
      </SideNavigation.Root>
    </SideNavigation.Provider>
  ),
};

export const Collapsed: Story = {
  args: { className: "h-[calc(100vh-2rem)]" },
  render: (args) => (
    <SideNavigation.Provider defaultCollapsed>
      <SideNavigation.Root {...args}>
        <SideNavigation.Header>
          <SideNavigation.Trigger aria-label="Toggle navigation">
            <PanelLeftIcon />
          </SideNavigation.Trigger>
        </SideNavigation.Header>
        <SideNavItems />
        <SideNavigation.Footer>
          <AccountMenu />
        </SideNavigation.Footer>
      </SideNavigation.Root>
    </SideNavigation.Provider>
  ),
};

export const Collapsible: Story = {
  args: { className: "outline-none" },
  render: function CollapsibleStory(args) {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <SideNavigation.Provider collapsed={collapsed} onCollapsedChange={setCollapsed}>
        <SideNavigation.Root {...args}>
          <SideNavigation.Header>
            <SideNavigation.Trigger
              aria-expanded={!collapsed}
              aria-label="Toggle navigation"
              className={collapsed ? "px-2" : ""}
            >
              <PanelLeftIcon />
            </SideNavigation.Trigger>
          </SideNavigation.Header>
          <SideNavItems />
          <SideNavigation.Footer>
            <AccountMenu />
          </SideNavigation.Footer>
        </SideNavigation.Root>
      </SideNavigation.Provider>
    );
  },
};
