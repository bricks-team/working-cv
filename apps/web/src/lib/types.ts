export interface CvLink {
  label: string;
  url: string;
}

export interface CvGalleryImage {
  height: number;
  id: string;
  width: number;
}

export interface ProfileData {
  bio?: string | null;
  displayName?: string | null;
  headline?: string | null;
  links?: CvLink[];
  location?: string | null;
  showExperienceTimeline?: boolean;
  website?: string | null;
}

export const employmentTypes = [
  "full-time",
  "part-time",
  "self-employed",
  "freelance",
  "contract",
  "internship",
  "apprenticeship",
  "seasonal",
] as const;

export type EmploymentType = (typeof employmentTypes)[number];

export const defaultEmploymentType: EmploymentType = "full-time";

export function isEmploymentType(value: unknown): value is EmploymentType {
  return employmentTypes.some((employmentType) => employmentType === value);
}

export interface PositionData {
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

export interface EducationData {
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

export interface CertificationData {
  credentialId?: string | null;
  endDate?: string | null;
  id: string;
  issuer: string;
  name: string;
  showInCv: boolean;
  startDate?: string | null;
  url?: string | null;
}

export interface SkillGroupData {
  id: string;
  name: string;
  showInCv: boolean;
  skills: string[];
}

export interface ProjectData {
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
