import { m } from "~/paraglide/messages";
import type { DashboardAction } from "./dashboard-navigation-content";

export function getDashboardShellActions(): readonly DashboardAction[] {
  return [
    {
      description: m.dashboard_actions_profile_description(),
      label: m.dashboard_actions_profile(),
      section: "profile",
    },
    {
      description: m.dashboard_actions_experience_description(),
      label: m.dashboard_actions_experience(),
      section: "positions",
    },
    {
      description: m.dashboard_actions_projects_description(),
      label: m.dashboard_actions_projects(),
      section: "projects",
    },
  ];
}

export function getDashboardShellLabels() {
  return {
    closeNavigationLabel: m.dashboard_navigation_close(),
    collapseNavigationLabel: m.dashboard_navigation_collapse(),
    editorLabel: m.dashboard_editor(),
    expandNavigationLabel: m.dashboard_navigation_expand(),
    openNavigationLabel: m.dashboard_navigation_open(),
    profileLabel: m.dashboard_view_public_cv(),
    profileSettingsLabel: m.dashboard_profile_settings(),
    sectionsLabel: m.dashboard_sections(),
    signOutLabel: m.dashboard_sign_out(),
    title: m.dashboard_title(),
  };
}
