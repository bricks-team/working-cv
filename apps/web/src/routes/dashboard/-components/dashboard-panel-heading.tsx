import type { DashboardEditorSection } from "./dashboard-sections";
import { m } from "~/paraglide/messages";

export function DashboardPanelHeading({ section }: { section: DashboardEditorSection }) {
  const titles = {
    profile: m.dashboard_edit_profile(),
    settings: m.dashboard_profile_settings(),
    positions: m.dashboard_experience(),
    educations: m.dashboard_education(),
    projects: m.dashboard_projects(),
    openSource: m.cv_open_source(),
    certifications: m.dashboard_certifications(),
    papers: m.dashboard_papers(),
    awards: m.cv_awards(),
  };
  return (
    <h2 className="mb-dimension-4 text-heading font-semibold text-foreground-neutral">
      {titles[section]}
    </h2>
  );
}
