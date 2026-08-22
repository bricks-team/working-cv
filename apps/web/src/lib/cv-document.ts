import { isEmploymentType, type CvGalleryImage, type EmploymentType } from "~/lib/types";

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
  images?: CvGalleryImage[];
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
  images?: CvGalleryImage[];
  kind?: string | null;
  showInCv: boolean;
  startDate?: string | null;
  tags?: string[];
  title: string;
  url?: string | null;
}

export interface CvSkillGroup {
  id: string;
  name: string;
  showInCv: boolean;
  skills: string[];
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
  skillGroupOrder?: string[];
  skillGroups?: CvSkillGroup[];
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
  "images",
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
  "images",
  "kind",
  "showInCv",
  "startDate",
  "tags",
  "title",
  "url",
]);

const skillGroupKeys = new Set(["id", "name", "showInCv", "skills"]);

const MAX_SKILLS_PER_GROUP = 40;
const MAX_SKILL_LENGTH = 64;

function hasOnlyKeys(value: Record<string, unknown>, allowedKeys: ReadonlySet<string>): boolean {
  return Object.keys(value).every((key) => allowedKeys.has(key));
}

const galleryImageKeys = new Set(["height", "id", "width"]);
const galleryImageIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function hasValidImages(value: unknown) {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= 3 &&
      value.every(
        (image) =>
          isPlainObject(image) &&
          hasOnlyKeys(image, galleryImageKeys) &&
          typeof image.id === "string" &&
          galleryImageIdPattern.test(image.id) &&
          typeof image.width === "number" &&
          Number.isInteger(image.width) &&
          image.width > 0 &&
          image.width <= 1600 &&
          typeof image.height === "number" &&
          Number.isInteger(image.height) &&
          image.height > 0 &&
          image.height <= 1600,
      ))
  );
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
        !hasValidImages(position.images) ||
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
    (value.certificationOrder !== undefined && !Array.isArray(value.certificationOrder)) ||
    (value.skillGroups !== undefined && !Array.isArray(value.skillGroups)) ||
    (value.skillGroupOrder !== undefined && !Array.isArray(value.skillGroupOrder))
  ) {
    throw new Error("Malformed document payload");
  }

  if (
    value.skillGroups?.some(
      (group) =>
        !isPlainObject(group) ||
        !hasOnlyKeys(group, skillGroupKeys) ||
        typeof group.id !== "string" ||
        group.id.length === 0 ||
        typeof group.name !== "string" ||
        group.name.length === 0 ||
        typeof group.showInCv !== "boolean" ||
        !Array.isArray(group.skills) ||
        group.skills.length > MAX_SKILLS_PER_GROUP ||
        group.skills.some(
          (skill) =>
            typeof skill !== "string" || skill.length === 0 || skill.length > MAX_SKILL_LENGTH,
        ),
    )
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
        typeof project.showInCv !== "boolean" ||
        !hasValidImages(project.images),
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
    skillGroups: normalizeItems(value.skillGroups),
  };
  assertDocument(normalized);
  return normalized;
}
