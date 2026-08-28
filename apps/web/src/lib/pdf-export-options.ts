import type { CvPdfData } from "./export-cv-pdf";

export interface CvPdfExportSelection {
  readonly certificationIds: readonly string[];
  readonly educationIds: readonly string[];
  readonly includeAvatar: boolean;
  readonly positionIds: readonly string[];
  readonly projectIds: readonly string[];
}

function selectedItems<T extends { readonly id: string }>(
  items: readonly T[],
  selectedIds: readonly string[],
) {
  const ids = new Set(selectedIds);
  return items.filter((item) => ids.has(item.id));
}

export function createDefaultCvPdfExportSelection(data: CvPdfData): CvPdfExportSelection {
  return {
    certificationIds: data.certifications.map((item) => item.id),
    educationIds: data.educations.map((item) => item.id),
    includeAvatar: Boolean(data.avatarUrl),
    positionIds: data.positions.map((item) => item.id),
    projectIds: data.projects.map((item) => item.id),
  };
}

export function applyCvPdfExportSelection(
  data: CvPdfData,
  selection: CvPdfExportSelection,
): CvPdfData {
  return {
    ...data,
    avatarUrl: selection.includeAvatar ? data.avatarUrl : undefined,
    certifications: selectedItems(data.certifications, selection.certificationIds),
    educations: selectedItems(data.educations, selection.educationIds),
    positions: selectedItems(data.positions, selection.positionIds),
    projects: selectedItems(data.projects, selection.projectIds),
  };
}
