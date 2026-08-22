import { routes } from "~/constants/routes";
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
      description: m.dashboard_actions_skills_description(),
      label: m.dashboard_actions_skills(),
      section: "skills",
    },
    {
      description: m.dashboard_actions_experience_description(),
      label: m.dashboard_actions_experience(),
      section: "positions",
    },
    {
      description: m.dashboard_actions_education_description(),
      label: m.dashboard_actions_education(),
      section: "educations",
    },
    {
      description: m.dashboard_actions_projects_description(),
      label: m.dashboard_actions_projects(),
      section: "projects",
    },
    {
      description: m.dashboard_actions_certifications_description(),
      label: m.dashboard_actions_certifications(),
      section: "certifications",
    },
  ];
}

export function getDashboardShellLabels() {
  return {
    analyticsLabel: m.dashboard_analytics(),
    closeNavigationLabel: m.dashboard_navigation_close(),
    collapseNavigationLabel: m.dashboard_navigation_collapse(),
    editorLabel: m.dashboard_editor(),
    insightsHref: routes.insights,
    insightsLabel: m.dashboard_actions_insights(),
    expandNavigationLabel: m.dashboard_navigation_expand(),
    openNavigationLabel: m.dashboard_navigation_open(),
    profileLabel: m.dashboard_view_public_cv(),
    profileSettingsLabel: m.dashboard_profile_settings(),
    sectionsLabel: m.dashboard_sections(),
    signOutLabel: m.dashboard_sign_out(),
    title: m.dashboard_title(),
  };
}
