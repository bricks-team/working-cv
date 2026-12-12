import { PanelLeftIcon, WorkingCvWordmark } from "@working-cv/icon";
import {
  Box,
  cn,
  Dialog,
  Flex,
  HStack,
  IconButton,
  SideNavigation,
} from "@working-cv/design-system";
import { useEffect, useState, type ReactNode } from "react";
import {
  DashboardNavigationContent,
  DashboardNavigationFooter,
  type DashboardAction,
} from "./dashboard-navigation-content";
import type { CvSection } from "~/components/cv-view";
import { createCvAppearancePalette } from "~/lib/cv-appearance";
import type { DashboardEditorSection, DashboardSection } from "./dashboard-sections";
import { CreateResumeDialog, type ResumeSelectorData } from "./resume-selector";

interface DashboardShellProps {
  readonly resumeSelector?: ResumeSelectorData;
  readonly actions?: readonly DashboardAction[];
  readonly activeSection: DashboardSection;
  readonly analyticsLabel: string;
  readonly connectionsLabel: string;
  readonly avatarUrl?: string;
  readonly closeNavigationLabel: string;
  readonly collapseNavigationLabel: string;
  readonly editorLabel: string;
  readonly editorPanel: ReactNode;
  readonly expandNavigationLabel: string;
  readonly handle: string;
  readonly homeLabel: string;
  readonly onAction: (section: DashboardEditorSection) => void;
  readonly onInsights?: () => void;
  readonly onMcp?: () => void;
  readonly onSignOut: () => void;
  readonly openNavigationLabel: string;
  readonly previewBackgroundColor?: string;
  readonly profileHref?: string;
  readonly insightsHref: string;
  readonly insightsLabel: string;
  readonly mcpHref: string;
  readonly mcpLabel: string;
  readonly profileLabel: string;
  readonly meLabel: string;
  readonly profileSettingsLabel: string;
  readonly sectionHref?: (section: CvSection) => string;
  readonly sectionsLabel: string;
  readonly signOutLabel: string;
  readonly title: string;
}

export function DashboardShell({
  resumeSelector,
  activeSection,
  actions,
  analyticsLabel,
  connectionsLabel,
  avatarUrl,
  closeNavigationLabel,
  collapseNavigationLabel,
  editorLabel,
  editorPanel,
  expandNavigationLabel,
  handle,
  homeLabel,
  onAction,
  onInsights,
  onMcp,
  onSignOut,
  openNavigationLabel,
  previewBackgroundColor,
  profileHref,
  insightsHref,
  insightsLabel,
  mcpHref,
  mcpLabel,
  profileLabel,
  meLabel,
  profileSettingsLabel,
  sectionHref,
  sectionsLabel,
  signOutLabel,
  title,
}: DashboardShellProps) {
  const [creating, setCreating] = useState(false);
  const [creationId, setCreationId] = useState<string | null>(null);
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
  const previewColumn = activeSection === "me" && "flex flex-1 flex-col";
  const previewStyle =
    activeSection === "me" && previewBackgroundColor
      ? {
          backgroundColor: previewBackgroundColor,
          color: createCvAppearancePalette(previewBackgroundColor).secondaryTextColor,
        }
      : undefined;
  const navigationProps = {
    onCreateResume: () => {
      setMobileOpen(false);
      setCreationId(crypto.randomUUID());
      setCreating(true);
    },
    resumeSelector,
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
    sectionHref,
    sectionsLabel,
  };
  const userMenuProps = {
    activeSection,
    meLabel,
    avatarUrl,
    handle,
    onSignOut,
    profileSettingsLabel,
    signOutLabel,
  };

  return (
    <Flex className="min-h-dvh w-full bg-background-layer text-foreground-neutral">
      <SideNavigation.Provider
        collapsed={navigationCollapsed}
        onCollapsedChange={setNavigationCollapsed}
      >
        <SideNavigation.Root
          aria-label={sectionsLabel}
          className="sticky top-0 hidden h-dvh md:flex"
        >
          <SideNavigation.Header>
            <Flex
              aria-hidden={navigationCollapsed || undefined}
              align="center"
              className={cn(
                "h-control-height-medium min-w-0 overflow-hidden pr-12 transition-[opacity,transform] duration-normal ease-easing-standard motion-reduce:transition-none",
                navigationCollapsed && "-translate-y-1 opacity-0",
              )}
              inert={navigationCollapsed || undefined}
            >
              <HStack
                align="center"
                aria-label={homeLabel}
                as="a"
                className="h-full rounded-control-small px-dimension-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring-color"
                href="/"
              >
                <WorkingCvWordmark className="h-dimension-3 w-auto shrink-0" />
              </HStack>
            </Flex>
            <SideNavigation.Trigger
              aria-label={navigationCollapsed ? expandNavigationLabel : collapseNavigationLabel}
            >
              <PanelLeftIcon />
            </SideNavigation.Trigger>
          </SideNavigation.Header>
          <DashboardNavigationContent {...navigationProps} />
          <DashboardNavigationFooter
            {...userMenuProps}
            profileHref={profileHref}
            profileLabel={profileLabel}
          />
        </SideNavigation.Root>

        <SideNavigation.Inset className="flex flex-col">
          <h1 className="sr-only">
            {activeSection === "insights" ? insightsLabel : null}
            {activeSection === "mcp" ? mcpLabel : null}
            {activeSection === "me" ? meLabel : null}
            {activeSection !== "insights" && activeSection !== "mcp" && activeSection !== "me"
              ? title
              : null}
          </h1>
          <header
            className="sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-dimension-2 border-border border-b bg-surface/95 px-global-gutter backdrop-blur max-md:flex"
            data-dashboard-mobile-header=""
          >
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger
                render={
                  <IconButton
                    aria-label={openNavigationLabel}
                    className="ml-[calc((var(--component-icon-medium)_-_var(--control-height-xlarge))/2)]"
                    icon={<PanelLeftIcon />}
                    size="xlarge"
                  />
                }
              />
              <Dialog.Content className="top-0 left-0 h-dvh max-h-none w-side-navigation-width-expanded max-w-full translate-x-0 translate-y-0 overscroll-contain rounded-none border-0 bg-transparent !p-0 shadow-none data-starting-style:-translate-x-full data-ending-style:-translate-x-full data-starting-style:scale-100 data-ending-style:scale-100 data-starting-style:opacity-100 data-ending-style:opacity-100 data-starting-style:will-change-transform data-ending-style:will-change-transform transition-transform duration-normal ease-easing-drawer motion-reduce:transition-none motion-reduce:duration-0">
                <Dialog.Title className="sr-only">{sectionsLabel}</Dialog.Title>
                <SideNavigation.Provider collapsed={false}>
                  <SideNavigation.Root
                    aria-label={sectionsLabel}
                    className="h-full w-full shadow-none"
                  >
                    <SideNavigation.Header className="flex items-center justify-between border-border border-b p-1 pl-4">
                      <WorkingCvWordmark className="h-dimension-3 w-auto" />
                      <Dialog.Close
                        aria-label={closeNavigationLabel}
                        className="static size-control-height-xlarge"
                      />
                    </SideNavigation.Header>
                    <DashboardNavigationContent
                      {...navigationProps}
                      onNavigate={() => setMobileOpen(false)}
                    />
                    <DashboardNavigationFooter
                      {...userMenuProps}
                      onNavigate={() => setMobileOpen(false)}
                      profileHref={profileHref}
                      profileLabel={profileLabel}
                    />
                  </SideNavigation.Root>
                </SideNavigation.Provider>
              </Dialog.Content>
            </Dialog.Root>
            <HStack
              align="center"
              aria-label={homeLabel}
              as="a"
              className="h-control-height-xlarge shrink-0 rounded-control-small focus-visible:outline-2 focus-visible:outline-focus-ring-color"
              href="/"
            >
              <WorkingCvWordmark className="h-dimension-3 w-auto" />
            </HStack>
            {resumeSelector?.currentName && (
              <span
                className="ml-auto min-w-0 truncate text-body-small text-foreground-muted"
                title={resumeSelector.currentName}
              >
                {resumeSelector.currentName}
              </span>
            )}
          </header>

          <Box
            className={cn(
              "min-w-0 flex-1",
              previewStyle ? "lg:px-7" : "px-global-gutter py-4 lg:px-7 lg:py-6",
              previewColumn,
            )}
            data-dashboard-content=""
            style={previewStyle}
          >
            <Box className={cn("mx-auto w-full max-w-4xl", previewColumn)}>
              <section className={cn(previewColumn)}>
                <h2 className="sr-only">{editorLabel}</h2>
                {editorPanel}
              </section>
            </Box>
          </Box>
        </SideNavigation.Inset>
      </SideNavigation.Provider>
      <CreateResumeDialog
        key={creationId}
        id={creationId}
        open={creating && Boolean(resumeSelector)}
        sourceName={resumeSelector?.currentName}
        revision={resumeSelector?.revision ?? null}
        onClose={() => setCreating(false)}
      />
    </Flex>
  );
}
