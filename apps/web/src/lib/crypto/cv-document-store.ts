import type { CvDocument, CvPosition, CvProfile, CvProject } from "./cv-document";
import { compareCvDateRanges } from "~/lib/cv-date";

function orderedItems<T extends { id: string }>(items: T[], order: string[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered = order.flatMap((id) => {
    const item = byId.get(id);
    if (!item) return [];
    byId.delete(id);
    return [item];
  });
  return [...ordered, ...byId.values()];
}

function insertByDate<T extends { id: string }>(
  items: T[],
  order: string[],
  nextItem: T,
  compare: (next: T, existing: T) => number,
) {
  const ordered = orderedItems(items, order);
  const insertionIndex = ordered.findIndex((item) => compare(nextItem, item) < 0);
  const nextOrder = ordered.map((item) => item.id);
  nextOrder.splice(insertionIndex === -1 ? nextOrder.length : insertionIndex, 0, nextItem.id);
  return nextOrder;
}

export function createEmptyCvDocument(): CvDocument {
  return {
    positionOrder: [],
    positions: [],
    profile: null,
    projectOrder: [],
    projects: [],
  };
}

export function updateProfileInDocument(
  document: CvDocument,
  profile: Partial<CvProfile>,
): CvDocument {
  return { ...document, profile: { ...(document.profile ?? {}), ...profile } };
}

export function addPositionToDocument(document: CvDocument, position: CvPosition): CvDocument {
  return {
    ...document,
    positionOrder: insertByDate(
      document.positions,
      document.positionOrder,
      position,
      compareCvDateRanges,
    ),
    positions: [...document.positions, position],
  };
}

export function updatePositionInDocument(
  document: CvDocument,
  id: string,
  position: Omit<CvPosition, "id">,
): CvDocument {
  return {
    ...document,
    positions: document.positions.map((item) => (item.id === id ? { ...position, id } : item)),
  };
}

export function deletePositionFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    positionOrder: document.positionOrder.filter((item) => item !== id),
    positions: document.positions.filter((item) => item.id !== id),
  };
}

export function addProjectToDocument(document: CvDocument, project: CvProject): CvDocument {
  return {
    ...document,
    projectOrder: insertByDate(
      document.projects,
      document.projectOrder,
      project,
      (next, existing) => compareCvDateRanges(next, existing, next.period, existing.period),
    ),
    projects: [...document.projects, project],
  };
}

export function updateProjectInDocument(
  document: CvDocument,
  id: string,
  project: Omit<CvProject, "id">,
): CvDocument {
  return {
    ...document,
    projects: document.projects.map((item) => (item.id === id ? { ...project, id } : item)),
  };
}

export function deleteProjectFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    projectOrder: document.projectOrder.filter((item) => item !== id),
    projects: document.projects.filter((item) => item.id !== id),
  };
}

export function reorderCvDocument(
  document: CvDocument,
  positionOrder: string[],
  projectOrder: string[],
): CvDocument {
  return { ...document, positionOrder: [...positionOrder], projectOrder: [...projectOrder] };
}

export function serializePublicCv(document: CvDocument): string {
  return JSON.stringify(document);
}
