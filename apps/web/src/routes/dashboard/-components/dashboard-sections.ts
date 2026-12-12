import {
  cvSectionIds,
  createDefaultCvSectionLayout,
  type CvSectionLayout,
} from "@working-cv/cv-document";
import type { CvSection } from "~/components/cv-view";
import { resolveSettingsTab, type SettingsTab } from "./settings-tabs";

export type DashboardSection = CvSection | "insights" | "mcp" | "me" | "settings";

export type DashboardEditorSection = Exclude<DashboardSection, "insights" | "mcp" | "me">;

const dashboardSections = [
  "profile",
  ...cvSectionIds,
  "settings",
] as const satisfies readonly DashboardEditorSection[];

export function getActiveSection(value: unknown): DashboardEditorSection | undefined {
  return dashboardSections.find((section) => section === value);
}

export function parseDashboardSearch(search: Record<string, unknown>): {
  section?: DashboardEditorSection;
  tab?: SettingsTab;
} {
  const section = getActiveSection(search.section);
  if (section === "settings" && search.tab !== undefined)
    return { section, tab: resolveSettingsTab(search.tab) };
  return section ? { section } : {};
}

export function resolveDashboardSection<T extends DashboardSection>(
  section: T,
  layout: CvSectionLayout = createDefaultCvSectionLayout(),
): T | "settings" {
  return layout.some(({ id, enabled }) => id === section && !enabled) ? "settings" : section;
}
