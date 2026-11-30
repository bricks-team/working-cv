import { resolveCvSectionLayout, type CvSectionLayout } from "@working-cv/cv-document";
import type { CvSection } from "~/components/cv-view";

export type DashboardSection = CvSection | "insights" | "mcp" | "settings";

export type DashboardEditorSection = Exclude<DashboardSection, "insights" | "mcp">;

export function resolveDashboardSection<T extends DashboardSection>(
  section: T,
  layout?: CvSectionLayout,
): T | "settings" {
  return resolveCvSectionLayout(layout).some(({ id, enabled }) => id === section && !enabled)
    ? "settings"
    : section;
}
