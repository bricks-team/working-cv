import type {
  CvCertification,
  CvDocument,
  CvEducation,
  CvPosition,
  CvProfile,
  CvProject,
  CvSkillGroup,
} from "./cv-document";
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

export function createEmptyCvDocument(): CvDocument {
  return {
    certificationOrder: [],
    certifications: [],
    educationOrder: [],
    educations: [],
    positionOrder: [],
    positions: [],
    profile: null,
    projectOrder: [],
    projects: [],
    skillGroupOrder: [],
    skillGroups: [],
  };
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

export function addSkillGroupToDocument(document: CvDocument, group: CvSkillGroup): CvDocument {
  return {
    ...document,
    skillGroupOrder: [...(document.skillGroupOrder ?? []), group.id],
    skillGroups: [...(document.skillGroups ?? []), group],
  };
}

export function updateSkillGroupInDocument(
  document: CvDocument,
  id: string,
  group: Omit<CvSkillGroup, "id">,
): CvDocument {
  return {
    ...document,
    skillGroups: (document.skillGroups ?? []).map((item) =>
      item.id === id ? { ...group, id } : item,
    ),
  };
}

export function deleteSkillGroupFromDocument(document: CvDocument, id: string): CvDocument {
  return {
    ...document,
    skillGroupOrder: (document.skillGroupOrder ?? []).filter((item) => item !== id),
    skillGroups: (document.skillGroups ?? []).filter((item) => item.id !== id),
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
  section: "certifications" | "educations" | "positions" | "projects" | "skills",
  order: string[],
): CvDocument {
  return match(section)
    .with("certifications", () => ({ ...document, certificationOrder: [...order] }))
    .with("educations", () => ({ ...document, educationOrder: [...order] }))
    .with("positions", () => ({ ...document, positionOrder: [...order] }))
    .with("projects", () => ({ ...document, projectOrder: [...order] }))
    .with("skills", () => ({ ...document, skillGroupOrder: [...order] }))
    .exhaustive();
}

export function serializePublicCv(document: CvDocument): string {
  const certifications = (document.certifications ?? []).filter((item) => item.showInCv);
  const educations = (document.educations ?? []).filter((item) => item.showInCv);
  const positions = document.positions.filter((item) => item.showInCv);
  const projects = document.projects.filter((item) => item.showInCv);
  const skillGroups = (document.skillGroups ?? []).filter(
    (item) => item.showInCv && item.skills.length > 0,
  );
  const certificationIds = new Set(certifications.map((item) => item.id));
  const educationIds = new Set(educations.map((item) => item.id));
  const positionIds = new Set(positions.map((item) => item.id));
  const projectIds = new Set(projects.map((item) => item.id));
  const skillGroupIds = new Set(skillGroups.map((item) => item.id));

  return JSON.stringify({
    ...document,
    certificationOrder: (document.certificationOrder ?? []).filter((id) =>
      certificationIds.has(id),
    ),
    certifications,
    educationOrder: (document.educationOrder ?? []).filter((id) => educationIds.has(id)),
    educations,
    positionOrder: document.positionOrder.filter((id) => positionIds.has(id)),
    positions,
    projectOrder: document.projectOrder.filter((id) => projectIds.has(id)),
    projects,
    skillGroupOrder: (document.skillGroupOrder ?? []).filter((id) => skillGroupIds.has(id)),
    skillGroups,
  });
}
