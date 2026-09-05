import type { CvSection } from "~/components/cv-view";

export type DashboardSection = CvSection | "insights" | "mcp" | "settings";

/** Sections the dashboard editor can render. Standalone pages live on their own routes. */
export type DashboardEditorSection = Exclude<DashboardSection, "insights" | "mcp">;
