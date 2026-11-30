import {
  createPublicCvDocument,
  resolveCvSectionLayout,
  type CvDocument,
} from "@working-cv/cv-document";
import { orderItems } from "./order-items";

export type CvReviewSection =
  | "profile"
  | "positions"
  | "projects"
  | "educations"
  | "certifications"
  | "papers"
  | "awards"
  | "appearance"
  | "sectionLayout";

function reviewSections(document: CvDocument) {
  return {
    profile: document.profile,
    positions: orderItems(document.positions, document.positionOrder),
    projects: orderItems(document.projects, document.projectOrder),
    educations: orderItems(document.educations ?? [], document.educationOrder ?? []),
    certifications: orderItems(document.certifications ?? [], document.certificationOrder ?? []),
    awards: orderItems(document.awards ?? [], document.awardOrder ?? []),
    papers: orderItems(document.papers ?? [], document.paperOrder ?? []),
    appearance: document.appearance ?? null,
    sectionLayout: document.sectionLayout
      ? resolveCvSectionLayout(document.sectionLayout)
          .filter((section) => section.enabled)
          .map(({ id }) => id)
      : null,
  };
}

export function reviewCvPublication(document: CvDocument, published: CvDocument | null) {
  const next = createPublicCvDocument(document);
  const currentSections = reviewSections(next);
  const publishedSections = published ? reviewSections(createPublicCvDocument(published)) : null;
  const changedSections = (Object.keys(currentSections) as CvReviewSection[]).filter((key) =>
    publishedSections
      ? JSON.stringify(currentSections[key]) !== JSON.stringify(publishedSections[key])
      : Array.isArray(currentSections[key])
        ? currentSections[key].length > 0
        : Boolean(currentSections[key]),
  );
  const entries = [
    ...document.positions,
    ...document.projects,
    ...(document.educations ?? []),
    ...(document.certifications ?? []),
    ...(document.papers ?? []),
    ...(document.awards ?? []),
  ];
  return {
    document: next,
    changedSections,
    hiddenCount: entries.filter((entry) => !entry.showInCv).length,
  };
}

export function cvCompletionSteps(document: CvDocument) {
  return {
    profile: Boolean(document.profile?.displayName?.trim() && document.profile?.headline?.trim()),
    experience: [...document.positions, ...document.projects, ...(document.educations ?? [])].some(
      (entry) => entry.showInCv,
    ),
    contact: Boolean(
      document.profile?.website ||
      document.profile?.phone ||
      document.profile?.email ||
      document.profile?.links?.length,
    ),
  };
}
