import type { CvSection } from "~/components/cv-view";

export type DashboardSection = CvSection | "insights" | "settings";

/** Sections the dashboard editor can render. Insights lives on its own route. */
export type DashboardEditorSection = Exclude<DashboardSection, "insights">;
