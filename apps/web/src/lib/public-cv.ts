import { parseCvDocument } from "~/lib/cv-document";
import { orderItems } from "~/lib/order-items";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
  SkillGroupData,
} from "~/lib/types";

export interface PublicCvData {
  certifications: CertificationData[];
  educations: EducationData[];
  positions: PositionData[];
  profile: ProfileData | null;
  projects: ProjectData[];
  skillGroups: SkillGroupData[];
}

export function parsePublicCvPayload(payload: string): PublicCvData {
  const value: unknown = JSON.parse(payload);
  let document;
  try {
    document = parseCvDocument(value);
  } catch {
    throw new Error("Invalid public CV payload");
  }

  return {
    certifications: orderItems(document.certifications ?? [], document.certificationOrder ?? [])
      .filter((certification) => certification.showInCv)
      .map((certification) => ({ ...certification })),
    educations: orderItems(document.educations ?? [], document.educationOrder ?? [])
      .filter((education) => education.showInCv)
      .map((education) => ({ ...education })),
    positions: orderItems(document.positions, document.positionOrder)
      .filter((position) => position.showInCv)
      .map((position) => ({
        id: position.id,
        company: position.company,
        companyId: position.companyId,
        description: position.description,
        images: position.images ? position.images.map((image) => ({ ...image })) : [],
        role: position.role,
        employmentType: position.employmentType,
        startDate: position.startDate,
        endDate: position.endDate,
        location: position.location,
        showInCv: position.showInCv,
      })),
    profile: document.profile
      ? {
          ...document.profile,
          links: document.profile.links ?? [],
        }
      : null,
    projects: orderItems(document.projects, document.projectOrder)
      .filter((project) => project.showInCv)
      .map((project) => ({
        id: project.id,
        title: project.title,
        startDate: project.startDate,
        endDate: project.endDate,
        kind: project.kind,
        showInCv: project.showInCv,
        description: project.description,
        images: project.images ? project.images.map((image) => ({ ...image })) : [],
        url: project.url,
        tags: project.tags ? [...project.tags] : [],
      })),
    skillGroups: orderItems(document.skillGroups ?? [], document.skillGroupOrder ?? [])
      .filter((group) => group.showInCv && group.skills.length > 0)
      .map((group) => ({ ...group, skills: [...group.skills] })),
  };
}
