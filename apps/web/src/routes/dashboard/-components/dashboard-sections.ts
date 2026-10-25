import type { CvSection } from "~/components/cv-view";

export type DashboardSection = CvSection | "insights" | "mcp" | "settings";

export type DashboardEditorSection = Exclude<DashboardSection, "insights" | "mcp">;
