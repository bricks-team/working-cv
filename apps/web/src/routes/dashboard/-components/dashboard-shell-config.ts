import {
  resolveCvSectionLayout,
  type CvSectionId,
  type CvSectionLayout,
} from "@working-cv/cv-document";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import type { DashboardAction } from "./dashboard-navigation-content";

export function getDashboardSectionLabels(): Record<CvSectionId, string> {
  return {
    positions: m.dashboard_actions_experience(),
    educations: m.dashboard_actions_education(),
    projects: m.dashboard_actions_projects(),
    certifications: m.dashboard_actions_certifications(),
    papers: m.dashboard_actions_papers(),
    awards: m.cv_awards(),
    openSource: m.cv_open_source(),
  };
}

export function getDashboardShellActions(layout?: CvSectionLayout): readonly DashboardAction[] {
  const labels = getDashboardSectionLabels();
  return [
    { label: m.dashboard_actions_profile(), section: "profile" },
    ...resolveCvSectionLayout(layout)
      .filter(({ enabled }) => enabled)
      .map(({ id }) => ({ label: labels[id], section: id })),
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
    meLabel: m.dashboard_view_my_cv(),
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
