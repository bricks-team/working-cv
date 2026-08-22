import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import type { DashboardEditorSection } from "./dashboard-sections";
import { isCvVisibility, type CvVisibility } from "./profile-settings-copy";

/**
 * Row counts of the editor the browser rendered last, so the next pending frame
 * can draw as many placeholders as the loaded panel will have.
 */
export interface DashboardSkeletonShape {
  readonly certifications: number;
  readonly educations: number;
  readonly linkCount: number;
  readonly positions: number;
  readonly preferredLocale: LanguagePreference;
  readonly projects: number;
  readonly username: string;
  readonly visibility: CvVisibility;
}

const storageKey = "working-cv.dashboard-skeleton-shape";
const maxCount = 20;

function clamp(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(Math.trunc(value), 0), maxCount)
    : 0;
}

export function readDashboardSkeletonShape(): DashboardSkeletonShape | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return undefined;
    const shape = parsed as Record<string, unknown>;
    return {
      certifications: clamp(shape.certifications),
      educations: clamp(shape.educations),
      linkCount: clamp(shape.linkCount),
      positions: clamp(shape.positions),
      preferredLocale:
        typeof shape.preferredLocale === "string" && isLanguagePreference(shape.preferredLocale)
          ? shape.preferredLocale
          : "auto",
      projects: clamp(shape.projects),
      username: typeof shape.username === "string" ? shape.username : "",
      visibility:
        typeof shape.visibility === "string" && isCvVisibility(shape.visibility)
          ? shape.visibility
          : "private",
    };
  } catch {
    return undefined;
  }
}

export function writeDashboardSkeletonShape(shape: DashboardSkeletonShape): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(shape));
  } catch {
    return;
  }
}

export function skeletonListItemCount(
  section: DashboardEditorSection,
  shape: DashboardSkeletonShape | undefined,
  fallback: number,
): number {
  if (!shape) return fallback;
  switch (section) {
    case "certifications":
      return shape.certifications;
    case "educations":
      return shape.educations;
    case "positions":
      return shape.positions;
    case "projects":
      return shape.projects;
    default:
      return fallback;
  }
}
