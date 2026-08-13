import { parseCvDocument } from "~/lib/crypto/cv-document";
import { orderItems } from "~/lib/order-items";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";

export interface PublicCvData {
  certifications: CertificationData[];
  educations: EducationData[];
  positions: PositionData[];
  profile: ProfileData | null;
  projects: ProjectData[];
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
    certifications: orderItems(
      document.certifications ?? [],
      document.certificationOrder ?? [],
    ).map((certification) => ({ ...certification })),
    educations: orderItems(document.educations ?? [], document.educationOrder ?? []).map(
      (education) => ({ ...education }),
    ),
    positions: orderItems(document.positions, document.positionOrder).map((position) => ({
      id: position.id,
      company: position.company,
      companyId: position.companyId,
      description: position.description,
      role: position.role,
      employmentType: position.employmentType,
      startDate: position.startDate,
      endDate: position.endDate,
      location: position.location,
    })),
    profile: document.profile
      ? {
          ...document.profile,
          links: document.profile.links ?? [],
        }
      : null,
    projects: orderItems(document.projects, document.projectOrder).map((project) => ({
      id: project.id,
      title: project.title,
      startDate: project.startDate,
      endDate: project.endDate,
      kind: project.kind,
      description: project.description,
      url: project.url,
      tags: project.tags ? [...project.tags] : [],
    })),
  };
}
