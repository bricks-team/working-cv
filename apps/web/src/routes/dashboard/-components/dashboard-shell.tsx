import { PanelLeftIcon, WorkingCvWordmark } from "@working-cv/icon";
import { Box, cn, Dialog, HStack, IconButton, SideNavigation } from "@working-cv/design-system";
import { useEffect, useState, type ReactNode } from "react";
import {
  DashboardNavigationContent,
  DashboardUserMenu,
  type DashboardAction,
} from "./dashboard-navigation-content";
import type { DashboardSection } from "./dashboard-sections";

interface DashboardShellProps {
  readonly actions: readonly DashboardAction[];
  readonly activeSection: DashboardSection;
  readonly avatarUrl?: string;
  readonly closeNavigationLabel: string;
  readonly collapseNavigationLabel: string;
  readonly editorLabel: string;
  readonly editorPanel: ReactNode;
  readonly expandNavigationLabel: string;
  readonly handle: string;
  readonly onAction: (section: DashboardSection) => void;
  readonly onSignOut: () => void;
  readonly openNavigationLabel: string;
  readonly profileHref?: string;
  readonly profileLabel: string;
  readonly profileSettingsLabel: string;
  readonly sectionsLabel: string;
  readonly signOutLabel: string;
  readonly title: string;
}

export function DashboardShell({
  activeSection,
  actions,
  avatarUrl,
  closeNavigationLabel,
  collapseNavigationLabel,
  editorLabel,
  editorPanel,
  expandNavigationLabel,
  handle,
  onAction,
  onSignOut,
  openNavigationLabel,
  profileHref,
  profileLabel,
  profileSettingsLabel,
  sectionsLabel,
  signOutLabel,
  title,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navigationCollapsed, setNavigationCollapsed] = useState(false);

  useEffect(() => {
    if (!window.matchMedia) {
      return;
    }

    const desktopMediaQuery = window.matchMedia("(min-width: 48rem)");
    const closeMobileNavigation = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    desktopMediaQuery.addEventListener("change", closeMobileNavigation);
    return () => desktopMediaQuery.removeEventListener("change", closeMobileNavigation);
  }, []);
  const navigationProps = {
    actions,
    activeSection,
    onAction,
    profileHref,
    profileLabel,
    profileSettingsLabel,
    sectionsLabel,
  };
  const userMenuProps = {
    avatarUrl,
    handle,
    onProfileSettings: () => onAction("settings"),
    onSignOut,
    profileSettingsLabel,
    signOutLabel,
  };

  return (
    <Box className="flex h-dvh w-screen overflow-hidden bg-background-layer text-foreground-neutral">
      <SideNavigation.Provider
        collapsed={navigationCollapsed}
        onCollapsedChange={setNavigationCollapsed}
      >
        <SideNavigation.Root aria-label={sectionsLabel} className="sticky top-0 hidden md:flex">
          <SideNavigation.Header>
            <div
              aria-hidden={navigationCollapsed || undefined}
              className={cn(
                "flex max-h-[calc(var(--control-height-small)*2+var(--dimension-2))] flex-col gap-dimension-2 overflow-hidden transition-[opacity,transform] duration-normal ease-easing-standard motion-reduce:transition-none",
                navigationCollapsed && "max-h-0 -translate-y-1 opacity-0",
              )}
              inert={navigationCollapsed || undefined}
            >
              <HStack
                align="center"
                className="h-control-height-small min-w-0 overflow-hidden pr-12 pl-2"
                as="a"
                href="/"
              >
                <WorkingCvWordmark className="h-3 w-auto shrink-0" />
              </HStack>
              <DashboardUserMenu {...userMenuProps} collapsed={navigationCollapsed} />
            </div>
            <SideNavigation.Trigger
              aria-expanded={!navigationCollapsed}
              aria-label={navigationCollapsed ? expandNavigationLabel : collapseNavigationLabel}
            >
              <PanelLeftIcon />
            </SideNavigation.Trigger>
          </SideNavigation.Header>
          <DashboardNavigationContent {...navigationProps} />
        </SideNavigation.Root>

        <SideNavigation.Inset className="flex flex-col">
          <h1 className="sr-only">{title}</h1>
          <header className="sticky top-0 z-20 hidden h-14 shrink-0 items-center justify-between border-border border-b bg-surface/95 px-4 backdrop-blur max-md:flex">
            <HStack align="center" as="a" href="/">
              <WorkingCvWordmark className="h-3 w-auto" />
            </HStack>

            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger
                render={
                  <IconButton
                    aria-label={openNavigationLabel}
                    icon={<PanelLeftIcon />}
                    size="small"
                  />
                }
              />
              <Dialog.Content className="top-0 left-0 h-dvh max-h-none w-[min(320px,100vw)] max-w-none translate-x-0 translate-y-0 overscroll-contain rounded-none bg-transparent !p-0 shadow-none data-starting-style:-translate-x-full data-ending-style:-translate-x-full data-starting-style:scale-100 data-ending-style:scale-100 data-starting-style:opacity-100 data-ending-style:opacity-100 data-starting-style:will-change-transform data-ending-style:will-change-transform transition-transform duration-normal ease-easing-drawer motion-reduce:transition-none motion-reduce:duration-0">
                <Dialog.Title className="sr-only">{sectionsLabel}</Dialog.Title>
                <SideNavigation.Provider collapsed={false}>
                  <SideNavigation.Root
                    aria-label={sectionsLabel}
                    className="h-full w-full shadow-none"
                  >
                    <SideNavigation.Header className="border-border border-b">
                      <div className="flex flex-col gap-dimension-2 pr-12">
                        <HStack align="center" className="h-control-height-small min-w-0 px-1">
                          <WorkingCvWordmark className="h-3 w-auto" />
                        </HStack>
                        <DashboardUserMenu
                          {...userMenuProps}
                          collapsed={false}
                          onNavigate={() => setMobileOpen(false)}
                        />
                      </div>
                      <Dialog.Close
                        aria-label={closeNavigationLabel}
                        className="absolute top-2 right-2"
                        style={{
                          minHeight: "var(--control-height-small)",
                          minWidth: "var(--control-height-small)",
                        }}
                      />
                    </SideNavigation.Header>
                    <DashboardNavigationContent
                      {...navigationProps}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </SideNavigation.Root>
                </SideNavigation.Provider>
              </Dialog.Content>
            </Dialog.Root>
          </header>

          <div
            className="min-h-full min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-7 lg:py-6"
            data-dashboard-content=""
          >
            <div className="mx-auto w-full max-w-4xl">
              <section className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
                <h2 className="sr-only">{editorLabel}</h2>
                {editorPanel}
              </section>
            </div>
          </div>
        </SideNavigation.Inset>
      </SideNavigation.Provider>
    </Box>
  );
}
