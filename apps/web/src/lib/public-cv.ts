import type { CvDocument } from "~/lib/crypto/cv-document";
import { orderItems } from "~/lib/order-items";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";

export const CV_BY_USERNAME_QUERY = `
  query CvByUsername($username: String!) {
    cvByUsername(username: $username) {
      canonicalUsername
      publicSnapshot {
        payload
      }
      redirected
    }
  }
`;

export interface CvByUsernameResult {
  cvByUsername: {
    canonicalUsername: string | null;
    publicSnapshot: { payload: string } | null;
    redirected: boolean;
  } | null;
}

export interface PublicCvData {
  positions: PositionData[];
  profile: ProfileData | null;
  projects: ProjectData[];
}

export function parsePublicCvPayload(payload: string): PublicCvData {
  const value: unknown = JSON.parse(payload);
  if (!value || typeof value !== "object") {
    throw new Error("Invalid public CV payload");
  }
  const document = value as Partial<CvDocument>;
  if (!Array.isArray(document.positions) || !Array.isArray(document.projects)) {
    throw new Error("Invalid public CV payload");
  }
  if (!Array.isArray(document.positionOrder) || !Array.isArray(document.projectOrder)) {
    throw new Error("Invalid public CV payload");
  }
  return {
    positions: orderItems(document.positions, document.positionOrder).map((position) => ({
      id: position.id,
      company: position.company,
      role: position.role,
      startDate: position.startDate,
      endDate: position.endDate,
      location: position.location,
      summary: position.summary,
      highlights: position.highlights ? [...position.highlights] : [],
    })),
    profile: document.profile
      ? {
          ...document.profile,
          links: document.profile.links ?? [],
          skills: document.profile.skills ?? [],
        }
      : null,
    projects: orderItems(document.projects, document.projectOrder).map((project) => ({
      id: project.id,
      title: project.title,
      startDate: project.startDate,
      endDate: project.endDate,
      period: project.period,
      kind: project.kind,
      description: project.description,
      url: project.url,
      tags: project.tags ? [...project.tags] : [],
    })),
  };
}
