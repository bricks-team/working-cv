import { parseCvDocument, type CvDocument } from "@working-cv/cv-document";
import { defaultCvAppearance } from "~/lib/cv-appearance";
import { orderItems } from "~/lib/order-items";

export function parsePublicCvPayload(payload: string) {
  const value: unknown = JSON.parse(payload);
  let document;
  try {
    document = parseCvDocument(value);
  } catch {
    throw new Error("Invalid public CV payload");
  }

  return toCvViewData(document);
}

export function toCvViewData(document: CvDocument) {
  return {
    sectionLayout: document.sectionLayout,
    appearance: document.appearance ?? defaultCvAppearance,
    certifications: orderItems(document.certifications, document.certificationOrder).filter(
      (item) => item.showInCv,
    ),
    awards: orderItems(document.awards, document.awardOrder).filter((item) => item.showInCv),
    papers: orderItems(document.papers, document.paperOrder).filter((item) => item.showInCv),
    educations: orderItems(document.educations, document.educationOrder).filter(
      (item) => item.showInCv,
    ),
    positions: orderItems(document.positions, document.positionOrder).filter(
      (item) => item.showInCv,
    ),
    projects: orderItems(document.projects, document.projectOrder).filter((item) => item.showInCv),
    profile: document.profile,
  };
}
