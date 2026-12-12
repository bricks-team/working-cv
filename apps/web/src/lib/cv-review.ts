import {
  createPublicCvDocument,
  createDefaultCvSectionLayout,
  type CvDocument,
} from "@working-cv/cv-document";
import { partition } from "es-toolkit";
import { orderItems } from "./order-items";

export type CvReviewSection = keyof ReturnType<typeof reviewSections>;

function reviewSections(document: CvDocument) {
  const [openSource, projects] = partition(
    orderItems(document.projects, document.projectOrder),
    (item) => item.section === "openSource",
  );
  return {
    profile: document.profile,
    positions: orderItems(document.positions, document.positionOrder),
    projects,
    openSource,
    educations: orderItems(document.educations, document.educationOrder),
    certifications: orderItems(document.certifications, document.certificationOrder),
    awards: orderItems(document.awards, document.awardOrder),
    papers: orderItems(document.papers, document.paperOrder),
    appearance: document.appearance ?? null,
    sectionLayout: document.sectionLayout.filter((section) => section.enabled).map(({ id }) => id),
  };
}

function entryCount(document: CvDocument) {
  return (
    document.positions.length +
    document.projects.length +
    document.educations.length +
    document.certifications.length +
    document.papers.length +
    document.awards.length
  );
}

export function reviewCvPublication(document: CvDocument, published: CvDocument | null) {
  const next = createPublicCvDocument(document);
  const currentSections = reviewSections(next);
  const publishedSections = published ? reviewSections(createPublicCvDocument(published)) : null;
  const changedSections = (Object.keys(currentSections) as CvReviewSection[]).filter((key) => {
    if (publishedSections)
      return JSON.stringify(currentSections[key]) !== JSON.stringify(publishedSections[key]);
    if (key === "sectionLayout")
      return (
        JSON.stringify(currentSections.sectionLayout) !==
        JSON.stringify(
          createDefaultCvSectionLayout()
            .filter(({ enabled }) => enabled)
            .map(({ id }) => id),
        )
      );
    return Array.isArray(currentSections[key])
      ? currentSections[key].length > 0
      : Boolean(currentSections[key]);
  });
  return {
    document: next,
    changedSections,
    hiddenCount: entryCount(document) - entryCount(next),
  };
}

export function cvCompletionSteps(document: CvDocument) {
  return {
    profile: Boolean(document.profile?.displayName?.trim() && document.profile?.headline?.trim()),
    experience: document.sectionLayout.some(({ id, enabled }) => {
      if (!enabled) return false;
      if (id === "positions") return document.positions.some((entry) => entry.showInCv);
      if (id === "educations") return document.educations.some((entry) => entry.showInCv);
      return (
        (id === "projects" || id === "openSource") &&
        document.projects.some((entry) => (entry.section ?? "projects") === id && entry.showInCv)
      );
    }),
    contact: Boolean(
      document.profile?.website ||
      document.profile?.phone ||
      document.profile?.email ||
      document.profile?.links?.length,
    ),
  };
}
