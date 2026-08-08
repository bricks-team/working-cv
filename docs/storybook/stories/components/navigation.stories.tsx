import {
  BriefcaseFilledIcon,
  FolderFilledIcon,
  PanelLeftIcon,
  SelectorIcon,
  UserFilledIcon,
} from "@working-cv/icon";
import {
  Avatar,
  Badge,
  Box,
  cn,
  Flex,
  Menu,
  SideNavigation,
  VStack,
} from "@working-cv/design-system";
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";

function AccountMenu({ collapsed }: { collapsed: boolean }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <button
            aria-label="working.cv"
            className={cn(
              "flex w-full items-center gap-3 rounded-control bg-transparent p-2 text-left outline-none transition-[background-color] duration-fast motion-reduce:transition-none hover:bg-background-transparent-hover focus-visible:bg-background-transparent-hover active:bg-background-transparent-pressed",
              collapsed && "justify-center px-0",
            )}
            type="button"
          />
        }
      >
        <Avatar className="shrink-0" size="36">
          <Avatar.Fallback>W</Avatar.Fallback>
        </Avatar>
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-body-small font-medium text-foreground-neutral",
            collapsed && "hidden",
          )}
        >
          working.cv
        </span>
      </Menu.Trigger>
      <Menu.Content matchReferenceWidth>
        <Menu.Item>Profile settings</Menu.Item>
        <Menu.Item>Sign out</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

function NavigationItems({ collapsed }: { collapsed: boolean }) {
  return (
    <>
      <SideNavigation.Header>
        <VStack className="pr-12 pl-2" gap="x3">
          <VStack
            className="group-data-[side-navigation-state=collapsed]/side-navigation:hidden"
            gap="x3"
          >
            <strong>Working CV</strong>
            <Badge variant="outline">Demo</Badge>
          </VStack>
          <AccountMenu collapsed={collapsed} />
        </VStack>
        <SideNavigation.Trigger aria-expanded={!collapsed} aria-label="Toggle navigation">
          <PanelLeftIcon />
        </SideNavigation.Trigger>
      </SideNavigation.Header>
      <SideNavigation.Content>
        <SideNavigation.Group>
          <SideNavigation.GroupLabel>Workspace</SideNavigation.GroupLabel>
          <SideNavigation.Item current>
            <SideNavigation.ItemPrefixIcon svg={<UserFilledIcon />} />
            <SideNavigation.ItemLabel>Overview</SideNavigation.ItemLabel>
          </SideNavigation.Item>
          <SideNavigation.Item>
            <SideNavigation.ItemPrefixIcon svg={<BriefcaseFilledIcon />} />
            <SideNavigation.ItemLabel>Experience</SideNavigation.ItemLabel>
            <Badge>3</Badge>
          </SideNavigation.Item>
          <SideNavigation.ItemCollapsibleRoot defaultOpen>
            <SideNavigation.ItemCollapsibleTrigger>
              <SideNavigation.ItemPrefixIcon svg={<FolderFilledIcon />} />
              <SideNavigation.ItemLabel>Documents</SideNavigation.ItemLabel>
              <SideNavigation.ItemSuffixIcon svg={<SelectorIcon />} />
            </SideNavigation.ItemCollapsibleTrigger>
            <SideNavigation.ItemCollapsibleContent>
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Published documents</SideNavigation.ItemLabel>
              </SideNavigation.Item>
              <SideNavigation.Item>
                <SideNavigation.ItemLabel>Draft documents</SideNavigation.ItemLabel>
              </SideNavigation.Item>
            </SideNavigation.ItemCollapsibleContent>
          </SideNavigation.ItemCollapsibleRoot>
          <SideNavigation.Item disabled>
            <SideNavigation.ItemPrefixIcon svg={<FolderFilledIcon />} />
            <SideNavigation.ItemLabel>Insights</SideNavigation.ItemLabel>
          </SideNavigation.Item>
        </SideNavigation.Group>
      </SideNavigation.Content>
      <SideNavigation.Footer>
        <SideNavigation.Item>
          <SideNavigation.ItemPrefixIcon svg={<UserFilledIcon />} />
          <SideNavigation.ItemLabel>Settings</SideNavigation.ItemLabel>
        </SideNavigation.Item>
      </SideNavigation.Footer>
    </>
  );
}

function DesktopNavigation({
  collapsed = false,
  tone = "neutral",
}: {
  collapsed?: boolean;
  tone?: "neutral" | "transparent";
}) {
  const [isCollapsed, setIsCollapsed] = useState(collapsed);
  const previousArg = useRef(collapsed);

  useEffect(() => {
    if (previousArg.current === collapsed) return;
    previousArg.current = collapsed;
    setIsCollapsed(collapsed);
  }, [collapsed]);

  return (
    <SideNavigation.Provider collapsed={isCollapsed} onCollapsedChange={setIsCollapsed}>
      <Flex style={{ minHeight: 520 }}>
        <SideNavigation.Root aria-label="Primary navigation" tone={tone}>
          <NavigationItems collapsed={isCollapsed} />
        </SideNavigation.Root>
        <SideNavigation.Inset style={{ padding: "var(--dimension-6)" }}>
          Page content
        </SideNavigation.Inset>
      </Flex>
    </SideNavigation.Provider>
  );
}

const meta = {
  args: { collapsed: false, tone: "neutral" },
  component: DesktopNavigation,
  title: "Catalog/SideNavigation",
} satisfies Meta<typeof DesktopNavigation>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = {};
export const Collapsed: Story = { args: { collapsed: true } };
export const Transparent: Story = { args: { tone: "transparent" } };
export const Dark: Story = { parameters: { theme: "dark" } };
export const LargeText: Story = {
  decorators: [
    (Story) => (
      <Box style={{ fontSize: "150%" }}>
        <Story />
      </Box>
    ),
  ],
};
