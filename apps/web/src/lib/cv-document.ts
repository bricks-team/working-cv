import { isEmploymentType, type EmploymentType } from "~/lib/types";

interface CvLink {
  label: string;
  url: string;
}

export interface CvProfile {
  bio?: string | null;
  displayName?: string | null;
  headline?: string | null;
  links?: CvLink[];
  location?: string | null;
  showExperienceTimeline?: boolean;
  website?: string | null;
}

export interface CvPosition {
  company: string;
  companyId?: string;
  description?: string | null;
  endDate?: string | null;
  employmentType: EmploymentType;
  id: string;
  location?: string | null;
  role: string;
  showInCv: boolean;
  startDate: string;
}

export interface CvEducation {
  degree?: string | null;
  description?: string | null;
  endDate?: string | null;
  fieldOfStudy?: string | null;
  id: string;
  institution: string;
  institutionId?: string;
  location?: string | null;
  showInCv: boolean;
  startDate?: string | null;
}

export interface CvCertification {
  credentialId?: string | null;
  endDate?: string | null;
  id: string;
  issuer: string;
  name: string;
  showInCv: boolean;
  startDate?: string | null;
  url?: string | null;
}

export interface CvProject {
  description?: string | null;
  endDate?: string | null;
  id: string;
  kind?: string | null;
  showInCv: boolean;
  startDate?: string | null;
  tags?: string[];
  title: string;
  url?: string | null;
}

export interface CvDocument {
  certificationOrder?: string[];
  certifications?: CvCertification[];
  educationOrder?: string[];
  educations?: CvEducation[];
  profile: CvProfile | null;
  positions: CvPosition[];
  projects: CvProject[];
  positionOrder: string[];
  projectOrder: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const positionKeys = new Set([
  "company",
  "companyId",
  "description",
  "endDate",
  "employmentType",
  "id",
  "location",
  "role",
  "showInCv",
  "startDate",
]);

const educationKeys = new Set([
  "degree",
  "description",
  "endDate",
  "fieldOfStudy",
  "id",
  "institution",
  "institutionId",
  "location",
  "showInCv",
  "startDate",
]);

const certificationKeys = new Set([
  "credentialId",
  "endDate",
  "id",
  "issuer",
  "name",
  "showInCv",
  "startDate",
  "url",
]);

const projectKeys = new Set([
  "description",
  "endDate",
  "id",
  "kind",
  "showInCv",
  "startDate",
  "tags",
  "title",
  "url",
]);

function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: ReadonlySet<string>): boolean {
  return Object.keys(value).every((key) => allowedKeys.has(key));
}

function assertDocument(value: unknown): asserts value is CvDocument {
  if (!isPlainObject(value)) {
    throw new Error("Malformed document payload");
  }

  if (value.profile !== null && !isPlainObject(value.profile)) {
    throw new Error("Malformed document payload");
  }

  if (
    !Array.isArray(value.positions) ||
    !Array.isArray(value.projects) ||
    !Array.isArray(value.positionOrder) ||
    !Array.isArray(value.projectOrder)
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.positions.some(
      (position) =>
        !isPlainObject(position) ||
        !hasOnlyKeys(position, positionKeys) ||
        !isEmploymentType(position.employmentType) ||
        typeof position.showInCv !== "boolean" ||
        (position.description !== undefined &&
          position.description !== null &&
          typeof position.description !== "string") ||
        (position.companyId !== undefined &&
          (typeof position.companyId !== "string" || position.companyId.length === 0)),
    )
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    (value.educations !== undefined && !Array.isArray(value.educations)) ||
    (value.educationOrder !== undefined && !Array.isArray(value.educationOrder)) ||
    (value.certifications !== undefined && !Array.isArray(value.certifications)) ||
    (value.certificationOrder !== undefined && !Array.isArray(value.certificationOrder))
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.educations?.some(
      (education) =>
        !isPlainObject(education) ||
        !hasOnlyKeys(education, educationKeys) ||
        typeof education.id !== "string" ||
        education.id.length === 0 ||
        typeof education.institution !== "string" ||
        education.institution.length === 0 ||
        typeof education.showInCv !== "boolean" ||
        (education.institutionId !== undefined &&
          (typeof education.institutionId !== "string" || education.institutionId.length === 0)),
    )
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.certifications?.some(
      (certification) =>
        !isPlainObject(certification) ||
        !hasOnlyKeys(certification, certificationKeys) ||
        typeof certification.id !== "string" ||
        certification.id.length === 0 ||
        typeof certification.issuer !== "string" ||
        certification.issuer.length === 0 ||
        typeof certification.name !== "string" ||
        certification.name.length === 0 ||
        typeof certification.showInCv !== "boolean",
    ) ||
    value.projects.some(
      (project) =>
        !isPlainObject(project) ||
        !hasOnlyKeys(project, projectKeys) ||
        typeof project.id !== "string" ||
        project.id.length === 0 ||
        typeof project.title !== "string" ||
        project.title.length === 0 ||
        typeof project.showInCv !== "boolean",
    )
  ) {
    throw new Error("Malformed document payload");
  }
}

export function parseCvDocument(value: unknown): CvDocument {
  if (!isPlainObject(value)) {
    throw new Error("Malformed document payload");
  }

  const normalizeItems = (items: unknown) =>
    Array.isArray(items)
      ? items.map((item) =>
          isPlainObject(item) && item.showInCv === undefined ? { ...item, showInCv: true } : item,
        )
      : items;
  const normalized = {
    ...value,
    certifications: normalizeItems(value.certifications),
    educations: normalizeItems(value.educations),
    positions: normalizeItems(value.positions),
    projects: normalizeItems(value.projects),
  };
  assertDocument(normalized);
  return normalized;
}
