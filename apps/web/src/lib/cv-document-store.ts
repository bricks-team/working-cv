import type {
  CvCertification,
  CvPaper,
  CvAward,
  CvDocument,
  CvEducation,
  CvPosition,
  CvProfile,
  CvProject,
  CvAppearance,
} from "@working-cv/cv-document";
import { match } from "ts-pattern";
import { compareCvDateRanges } from "~/lib/cv-date";
import { orderItems } from "~/lib/order-items";

function insertByDate<T extends { id: string }>(
  items: T[],
  order: string[],
  nextItem: T,
  compare: (next: T, existing: T) => number,
) {
  const ordered = orderItems(items, order);
  const insertionIndex = ordered.findIndex((item) => compare(nextItem, item) < 0);
  const nextOrder = ordered.map((item) => item.id);
  nextOrder.splice(insertionIndex === -1 ? nextOrder.length : insertionIndex, 0, nextItem.id);
  return nextOrder;
}

export function addEducationToDocument(document: CvDocument, education: CvEducation): CvDocument {
  const educations = document.educations ?? [];
  return {
    ...document,
    educationOrder: insertByDate(
      educations,
      document.educationOrder ?? [],
      education,
      compareCvDateRanges,
    ),
    educations: [...educations, education],
  };
}

export function updateEducationInDocument(
  document: CvDocument,
  id: string,
  education: Omit<CvEducation, "id">,
): CvDocument {
  return {
    ...document,
    educations: (document.educations ?? []).map((item) =>
      item.id === id ? { ...education, id } : item,
    ),
  };
}

export function deleteEducationFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    educationOrder: (document.educationOrder ?? []).filter((item) => item !== id),
    educations: (document.educations ?? []).filter((item) => item.id !== id),
  };
}

export function addCertificationToDocument(
  document: CvDocument,
  certification: CvCertification,
): CvDocument {
  const certifications = document.certifications ?? [];
  return {
    ...document,
    certificationOrder: insertByDate(
      certifications,
      document.certificationOrder ?? [],
      certification,
      compareCvDateRanges,
    ),
    certifications: [...certifications, certification],
  };
}

export function updateCertificationInDocument(
  document: CvDocument,
  id: string,
  certification: Omit<CvCertification, "id">,
): CvDocument {
  return {
    ...document,
    certifications: (document.certifications ?? []).map((item) =>
      item.id === id ? { ...certification, id } : item,
    ),
  };
}

export function deleteCertificationFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    certificationOrder: (document.certificationOrder ?? []).filter((item) => item !== id),
    certifications: (document.certifications ?? []).filter((item) => item.id !== id),
  };
}

export function addPaperToDocument(document: CvDocument, paper: CvPaper): CvDocument {
  const papers = document.papers ?? [];
  return {
    ...document,
    paperOrder: insertByDate(papers, document.paperOrder ?? [], paper, compareCvDateRanges),
    papers: [...papers, paper],
  };
}

export function updatePaperInDocument(
  document: CvDocument,
  id: string,
  paper: Omit<CvPaper, "id">,
): CvDocument {
  return {
    ...document,
    papers: (document.papers ?? []).map((item) => (item.id === id ? { ...paper, id } : item)),
  };
}

export function deletePaperFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    paperOrder: (document.paperOrder ?? []).filter((item) => item !== id),
    papers: (document.papers ?? []).filter((item) => item.id !== id),
  };
}

export function addAwardToDocument(document: CvDocument, award: CvAward): CvDocument {
  const awards = document.awards ?? [];
  return {
    ...document,
    awardOrder: insertByDate(awards, document.awardOrder ?? [], award, compareCvDateRanges),
    awards: [...awards, award],
  };
}

export function updateAwardInDocument(
  document: CvDocument,
  id: string,
  award: Omit<CvAward, "id">,
): CvDocument {
  return {
    ...document,
    awards: (document.awards ?? []).map((item) => (item.id === id ? { ...award, id } : item)),
  };
}

export function deleteAwardFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    awardOrder: (document.awardOrder ?? []).filter((item) => item !== id),
    awards: (document.awards ?? []).filter((item) => item.id !== id),
  };
}

export function updateProfileInDocument(
  document: CvDocument,
  profile: Partial<CvProfile>,
): CvDocument {
  return { ...document, profile: { ...(document.profile ?? {}), ...profile } };
}

export function updateAppearanceInDocument(
  document: CvDocument,
  appearance: CvAppearance,
): CvDocument {
  return { ...document, appearance };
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
      compareCvDateRanges,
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
  section: "awards" | "papers" | "certifications" | "educations" | "positions" | "projects",
  order: string[],
): CvDocument {
  return match(section)
    .with("awards", () => ({ ...document, awardOrder: [...order] }))
    .with("papers", () => ({ ...document, paperOrder: [...order] }))
    .with("certifications", () => ({ ...document, certificationOrder: [...order] }))
    .with("educations", () => ({ ...document, educationOrder: [...order] }))
    .with("positions", () => ({ ...document, positionOrder: [...order] }))
    .with("projects", () => ({ ...document, projectOrder: [...order] }))
    .exhaustive();
}
