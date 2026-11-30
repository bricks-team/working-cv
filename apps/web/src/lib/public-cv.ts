import {
  parseCvDocument,
  type CvAppearance,
  type CvDocument,
  type CvCertification,
  type CvPaper,
  type CvAward,
  type CvEducation,
  type CvPosition,
  type CvProfile,
  type CvProject,
  type CvSectionLayout,
} from "@working-cv/cv-document";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { orderItems } from "~/lib/order-items";

interface PublicCvData {
  appearance: CvAppearance;
  certifications: CvCertification[];
  papers: CvPaper[];
  awards: CvAward[];
  educations: CvEducation[];
  positions: CvPosition[];
  profile: CvProfile | null;
  projects: CvProject[];
  sectionLayout?: CvSectionLayout;
}

export function parsePublicCvPayload(payload: string): PublicCvData {
  const value: unknown = JSON.parse(payload);
  let document;
  try {
    document = parseCvDocument(value);
  } catch {
    throw new Error("Invalid public CV payload");
  }

  return toCvViewData(document);
}

export function toCvViewData(document: CvDocument): PublicCvData {
  return {
    sectionLayout: document.sectionLayout,
    appearance: document.appearance ?? defaultCvAppearance,
    certifications: orderItems(document.certifications ?? [], document.certificationOrder ?? [])
      .filter((certification) => certification.showInCv)
      .map((certification) => ({ ...certification })),
    awards: orderItems(document.awards ?? [], document.awardOrder ?? []).filter(
      (award) => award.showInCv,
    ),
    papers: orderItems(document.papers ?? [], document.paperOrder ?? [])
      .filter((paper) => paper.showInCv)
      .map((paper) => ({ ...paper })),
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
        section: project.section,
        showInCv: project.showInCv,
        description: project.description,
        images: project.images ? project.images.map((image) => ({ ...image })) : [],
        url: project.url,
        tags: project.tags ? [...project.tags] : [],
      })),
  };
}
