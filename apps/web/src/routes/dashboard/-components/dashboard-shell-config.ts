import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { DashboardAction } from "./dashboard-navigation-content";

export function getDashboardShellActions(): readonly DashboardAction[] {
  return [
    {
      label: m.dashboard_actions_profile(),
      section: "profile",
    },
    {
      label: m.dashboard_actions_experience(),
      section: "positions",
    },
    {
      label: m.dashboard_actions_education(),
      section: "educations",
    },
    {
      label: m.dashboard_actions_projects(),
      section: "projects",
    },
    {
      label: m.dashboard_actions_certifications(),
      section: "certifications",
    },
    {
      label: m.dashboard_actions_papers(),
      section: "papers",
    },
    {
      label: m.cv_awards(),
      section: "awards",
    },
  ];
}

export function getDashboardShellLabels() {
  return {
    analyticsLabel: m.dashboard_analytics(),
    connectionsLabel: m.dashboard_connections(),
    closeNavigationLabel: m.dashboard_navigation_close(),
    collapseNavigationLabel: m.dashboard_navigation_collapse(),
    editorLabel: m.dashboard_editor(),
    insightsHref: routes.insights,
    insightsLabel: m.dashboard_actions_insights(),
    mcpHref: routes.mcp,
    mcpLabel: m.dashboard_mcp(),
    expandNavigationLabel: m.dashboard_navigation_expand(),
    homeLabel: m.explore_home(),
    openNavigationLabel: m.dashboard_navigation_open(),
    profileLabel: m.dashboard_view_public_cv(),
    profileSettingsLabel: m.dashboard_profile_settings(),
    sectionsLabel: m.dashboard_sections(),
    signOutLabel: m.dashboard_sign_out(),
    title: m.dashboard_title(),
  };
}
