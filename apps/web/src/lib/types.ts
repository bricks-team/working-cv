export interface CvLink {
  label: string;
  url: string;
}

export interface ProfileData {
  bio?: string | null;
  displayName?: string | null;
  headline?: string | null;
  links?: CvLink[];
  location?: string | null;
  skills?: string[];
  website?: string | null;
}

export interface PositionData {
  company: string;
  endDate?: string | null;
  highlights?: string[];
  id: string;
  location?: string | null;
  role: string;
  startDate: string;
  summary?: string | null;
}

export interface ProjectData {
  description?: string | null;
  endDate?: string | null;
  id: string;
  kind?: string | null;
  startDate?: string | null;
  tags?: string[];
  title: string;
  url?: string | null;
}
