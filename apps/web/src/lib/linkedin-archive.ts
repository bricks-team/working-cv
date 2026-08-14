import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import type { CvDocument } from "~/lib/crypto/cv-document";
import { defaultEmploymentType, employmentTypes, type EmploymentType } from "~/lib/types";

export type LinkedInPositionImport = Omit<PositionData, "id">;
export type LinkedInEducationImport = Omit<EducationData, "id">;
export type LinkedInCertificationImport = Omit<CertificationData, "id">;
export type LinkedInProjectImport = Omit<ProjectData, "id">;

export interface LinkedInArchiveDraft {
  certifications: LinkedInCertificationImport[];
  educations: LinkedInEducationImport[];
  positions: LinkedInPositionImport[];
  profile: ProfileData | null;
  projects: LinkedInProjectImport[];
  warnings: {
    defaultedEmploymentTypes: number;
    skippedRows: number;
  };
}

export type LinkedInArchiveImport = Omit<LinkedInArchiveDraft, "warnings">;

export type LinkedInArchiveErrorCode =
  | "archive_too_large"
  | "invalid_archive"
  | "no_supported_data";

export class LinkedInArchiveError extends Error {
  constructor(readonly code: LinkedInArchiveErrorCode) {
    super(code);
    this.name = "LinkedInArchiveError";
  }
}

const maximumCompressedBytes = 25 * 1024 * 1024;
const maximumExtractedBytes = 10 * 1024 * 1024;
const maximumFiles = 20;
const maximumRowsPerFile = 2_000;
const supportedFiles = new Set(["certifications", "education", "positions", "profile", "projects"]);

const monthByName: Readonly<Record<string, string>> = {
  apr: "04",
  april: "04",
  aug: "08",
  august: "08",
  dec: "12",
  december: "12",
  feb: "02",
  february: "02",
  jan: "01",
  january: "01",
  jul: "07",
  july: "07",
  jun: "06",
  june: "06",
  mar: "03",
  march: "03",
  may: "05",
  nov: "11",
  november: "11",
  oct: "10",
  october: "10",
  sep: "09",
  sept: "09",
  september: "09",
};

function baseName(value: string) {
  return value.split(/[\\/]/).at(-1) ?? value;
}

function fileKind(value: string) {
  return baseName(value)
    .replace(/\.csv$/i, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z]/g, "");
}

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]/g, "");
}

function clean(value: string | undefined, maximumLength: number) {
  const cleaned = value?.replace(/\r\n?/g, "\n").trim();
  return cleaned ? cleaned.slice(0, maximumLength) : null;
}

function safeUrl(value: string | undefined) {
  const cleaned = clean(value, 2_048);
  if (!cleaned) return null;
  try {
    const url = new URL(cleaned);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizeDate(value: string | undefined) {
  const cleaned = clean(value, 64);
  if (!cleaned) return null;

  const iso = /^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/.exec(cleaned);
  if (iso) {
    const month = Number(iso[2]);
    return month >= 1 && month <= 12 ? `${iso[1]}-${String(month).padStart(2, "0")}` : null;
  }

  const named = /^([A-Za-z]+)\s+(\d{4})$/.exec(cleaned);
  if (named) {
    const monthName = named.at(1);
    const year = named.at(2);
    if (!monthName || !year) return null;
    const month = monthByName[monthName.toLocaleLowerCase("en")];
    return month ? `${year}-${month}` : null;
  }

  const numeric = /^(\d{1,2})[-/.](\d{4})$/.exec(cleaned);
  if (numeric) {
    const month = Number(numeric[1]);
    return month >= 1 && month <= 12 ? `${numeric[2]}-${String(month).padStart(2, "0")}` : null;
  }

  return null;
}

function parseEmploymentType(value: string | undefined): EmploymentType | null {
  const normalized = value
    ?.trim()
    .toLocaleLowerCase("en")
    .replace(/[\s_]+/g, "-");
  if (!normalized) return null;
  if (employmentTypes.some((employmentType) => employmentType === normalized)) {
    return normalized as EmploymentType;
  }
  const aliases: Readonly<Record<string, EmploymentType>> = {
    apprentice: "apprenticeship",
    contractor: "contract",
    fulltime: "full-time",
    intern: "internship",
    parttime: "part-time",
    selfemployed: "self-employed",
  };
  return aliases[normalized.replaceAll("-", "")] ?? null;
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let field = "";
  let quoted = false;
  let row: string[] = [];

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      if (rows.length > maximumRowsPerFile) throw new LinkedInArchiveError("archive_too_large");
      field = "";
      row = [];
    } else if (character !== "\r") {
      field += character;
    }
  }

  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  if (rows.length === 0) return [];

  const [headerRow] = rows;
  if (!headerRow) return [];
  const headers = headerRow.map(normalizeHeader);
  return rows
    .slice(1)
    .map((values) =>
      Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
    );
}

type CsvRow = Record<string, string>;

function fieldValue(row: CsvRow, ...headers: string[]) {
  for (const header of headers) {
    const found = row[normalizeHeader(header)];
    if (found?.trim()) return found;
  }
  return undefined;
}

export function parseLinkedInCsvFiles(files: ReadonlyMap<string, string>): LinkedInArchiveDraft {
  const rowsByKind = new Map<string, CsvRow[]>();
  for (const [name, text] of files) {
    const kind = fileKind(name);
    if (supportedFiles.has(kind)) rowsByKind.set(kind, parseCsv(text));
  }
  if (rowsByKind.size === 0) throw new LinkedInArchiveError("no_supported_data");

  let defaultedEmploymentTypes = 0;
  let skippedRows = 0;

  const positions = (rowsByKind.get("positions") ?? []).flatMap<LinkedInPositionImport>((row) => {
    const company = clean(fieldValue(row, "Company Name", "Company"), 200);
    const role = clean(fieldValue(row, "Title", "Position"), 200);
    const startDate = normalizeDate(fieldValue(row, "Started On", "Start Date"));
    if (!company || !role || !startDate) {
      skippedRows += 1;
      return [];
    }
    const importedEmploymentType = parseEmploymentType(fieldValue(row, "Employment Type"));
    if (!importedEmploymentType) defaultedEmploymentTypes += 1;
    return [
      {
        company,
        description: clean(fieldValue(row, "Description"), 10_000),
        endDate: normalizeDate(fieldValue(row, "Finished On", "End Date")),
        employmentType: importedEmploymentType ?? defaultEmploymentType,
        location: clean(fieldValue(row, "Location"), 200),
        role,
        startDate,
      },
    ];
  });

  const educations = (rowsByKind.get("education") ?? []).flatMap<LinkedInEducationImport>((row) => {
    const institution = clean(fieldValue(row, "School Name", "School"), 200);
    if (!institution) {
      skippedRows += 1;
      return [];
    }
    return [
      {
        degree: clean(fieldValue(row, "Degree Name", "Degree"), 200),
        description: clean(fieldValue(row, "Notes", "Activities", "Description"), 10_000),
        endDate: normalizeDate(fieldValue(row, "End Date", "Finished On")),
        fieldOfStudy: clean(fieldValue(row, "Field Of Study", "Field of Study"), 200),
        institution,
        location: clean(fieldValue(row, "Location"), 200),
        startDate: normalizeDate(fieldValue(row, "Start Date", "Started On")),
      },
    ];
  });

  const certifications = (
    rowsByKind.get("certifications") ?? []
  ).flatMap<LinkedInCertificationImport>((row) => {
    const name = clean(fieldValue(row, "Name"), 200);
    const issuer = clean(fieldValue(row, "Authority", "Issuer", "Issuing Organization"), 200);
    if (!name || !issuer) {
      skippedRows += 1;
      return [];
    }
    return [
      {
        credentialId: clean(fieldValue(row, "License Number", "Credential ID"), 200),
        endDate: normalizeDate(fieldValue(row, "Finished On", "Expiration Date", "End Date")),
        issuer,
        name,
        startDate: normalizeDate(fieldValue(row, "Started On", "Issue Date", "Start Date")),
        url: safeUrl(fieldValue(row, "Url", "URL", "Credential URL")),
      },
    ];
  });

  const projects = (rowsByKind.get("projects") ?? []).flatMap<LinkedInProjectImport>((row) => {
    const title = clean(fieldValue(row, "Title", "Name"), 200);
    if (!title) {
      skippedRows += 1;
      return [];
    }
    return [
      {
        description: clean(fieldValue(row, "Description"), 10_000),
        endDate: normalizeDate(fieldValue(row, "Finished On", "End Date")),
        kind: null,
        startDate: normalizeDate(fieldValue(row, "Started On", "Start Date")),
        tags: [],
        title,
        url: safeUrl(fieldValue(row, "Url", "URL")),
      },
    ];
  });

  const profileRow = rowsByKind.get("profile")?.[0];
  const profile = profileRow
    ? {
        bio: clean(fieldValue(profileRow, "Summary", "About"), 10_000),
        displayName:
          clean(
            [fieldValue(profileRow, "First Name"), fieldValue(profileRow, "Last Name")]
              .filter(Boolean)
              .join(" "),
            200,
          ) ?? null,
        headline: clean(fieldValue(profileRow, "Headline"), 300),
        links: [],
        location: clean(fieldValue(profileRow, "Geo Location", "Location", "Address"), 200),
        website: safeUrl(fieldValue(profileRow, "Websites", "Website")),
      }
    : null;
  const hasProfile = profile && Object.values(profile).some((entry) => entry && entry.length !== 0);

  if (
    positions.length === 0 &&
    educations.length === 0 &&
    certifications.length === 0 &&
    projects.length === 0 &&
    !hasProfile
  ) {
    throw new LinkedInArchiveError("no_supported_data");
  }

  return {
    certifications,
    educations,
    positions,
    profile: hasProfile ? profile : null,
    projects,
    warnings: { defaultedEmploymentTypes, skippedRows },
  };
}

function unzipArchive(data: Uint8Array) {
  return new Promise<ReadonlyMap<string, string>>((resolve, reject) => {
    let extractedBytes = 0;
    let extractedFiles = 0;
    void import("fflate").then(({ strFromU8, unzip }) => {
      try {
        unzip(
          data,
          {
            filter: (file) => {
              const supported =
                file.name.toLocaleLowerCase("en").endsWith(".csv") &&
                supportedFiles.has(fileKind(file.name));
              if (!supported) return false;
              extractedBytes += file.originalSize;
              extractedFiles += 1;
              if (extractedBytes > maximumExtractedBytes || extractedFiles > maximumFiles) {
                throw new LinkedInArchiveError("archive_too_large");
              }
              return true;
            },
          },
          (error, unzipped) => {
            if (error) {
              reject(new LinkedInArchiveError("invalid_archive"));
              return;
            }
            resolve(
              new Map(Object.entries(unzipped).map(([name, bytes]) => [name, strFromU8(bytes)])),
            );
          },
        );
      } catch (error) {
        reject(
          error instanceof LinkedInArchiveError
            ? error
            : new LinkedInArchiveError("invalid_archive"),
        );
      }
    }, reject);
  });
}

export async function parseLinkedInArchiveFiles(files: readonly File[]) {
  if (files.length === 0 || files.length > maximumFiles) {
    throw new LinkedInArchiveError(files.length === 0 ? "no_supported_data" : "archive_too_large");
  }
  if (files.some((file) => file.size > maximumCompressedBytes)) {
    throw new LinkedInArchiveError("archive_too_large");
  }

  const zipFiles = files.filter((file) => file.name.toLocaleLowerCase("en").endsWith(".zip"));
  if (zipFiles.length > 0) {
    if (files.length !== 1 || zipFiles.length !== 1) {
      throw new LinkedInArchiveError("invalid_archive");
    }
    const [zipFile] = zipFiles;
    if (!zipFile) throw new LinkedInArchiveError("invalid_archive");
    const data = new Uint8Array(await zipFile.arrayBuffer());
    return parseLinkedInCsvFiles(await unzipArchive(data));
  }

  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  if (totalBytes > maximumExtractedBytes) {
    throw new LinkedInArchiveError("archive_too_large");
  }
  if (files.some((file) => !file.name.toLocaleLowerCase("en").endsWith(".csv"))) {
    throw new LinkedInArchiveError("invalid_archive");
  }
  const csvEntries = await Promise.all(
    files.map(async (file) => [file.name, await file.text()] as const),
  );
  return parseLinkedInCsvFiles(new Map(csvEntries));
}

function itemKey(values: readonly (string | null | undefined)[]) {
  return values
    .map((value) => value?.normalize("NFKC").trim().toLocaleLowerCase("en") ?? "")
    .join("\u0000");
}

function appendUnique<Stored, Imported>({
  create,
  createId,
  existing,
  imported,
  key,
}: {
  create: (item: Imported, id: string) => Stored;
  createId: () => string;
  existing: readonly Stored[];
  imported: readonly Imported[];
  key: (item: Stored | Imported) => string;
}) {
  const seen = new Set(existing.map(key));
  const additions: Stored[] = [];
  for (const item of imported) {
    const nextKey = key(item);
    if (seen.has(nextKey)) continue;
    seen.add(nextKey);
    additions.push(create(item, createId()));
  }
  return additions;
}

export function mergeLinkedInArchiveIntoDocument(
  document: CvDocument,
  imported: LinkedInArchiveImport,
  createId: () => string = () => crypto.randomUUID(),
): CvDocument {
  const positions = appendUnique({
    create: (position, id) => ({ ...position, id }),
    createId,
    existing: document.positions,
    imported: imported.positions,
    key: (position) =>
      itemKey([position.company, position.role, position.startDate, position.endDate]),
  });
  const educations = appendUnique({
    create: (education, id) => ({ ...education, id }),
    createId,
    existing: document.educations ?? [],
    imported: imported.educations,
    key: (education) =>
      itemKey([
        education.institution,
        education.degree,
        education.fieldOfStudy,
        education.startDate,
        education.endDate,
      ]),
  });
  const certifications = appendUnique({
    create: (certification, id) => ({ ...certification, id }),
    createId,
    existing: document.certifications ?? [],
    imported: imported.certifications,
    key: (certification) =>
      itemKey([certification.name, certification.issuer, certification.credentialId]),
  });
  const projects = appendUnique({
    create: (project, id) => ({ ...project, id }),
    createId,
    existing: document.projects,
    imported: imported.projects,
    key: (project) => itemKey([project.title, project.startDate, project.endDate]),
  });
  const currentProfile = document.profile ?? {};
  const importedProfile = imported.profile ?? {};
  const profile = imported.profile
    ? {
        bio: currentProfile.bio || importedProfile.bio || null,
        displayName: currentProfile.displayName || importedProfile.displayName || null,
        headline: currentProfile.headline || importedProfile.headline || null,
        links:
          currentProfile.links && currentProfile.links.length > 0
            ? currentProfile.links
            : (importedProfile.links ?? []),
        location: currentProfile.location || importedProfile.location || null,
        showExperienceTimeline: currentProfile.showExperienceTimeline,
        website: currentProfile.website || importedProfile.website || null,
      }
    : document.profile;

  return {
    ...document,
    certificationOrder: [
      ...(document.certificationOrder ?? []),
      ...certifications.map(({ id }) => id),
    ],
    certifications: [...(document.certifications ?? []), ...certifications],
    educationOrder: [...(document.educationOrder ?? []), ...educations.map(({ id }) => id)],
    educations: [...(document.educations ?? []), ...educations],
    positionOrder: [...document.positionOrder, ...positions.map(({ id }) => id)],
    positions: [...document.positions, ...positions],
    profile,
    projectOrder: [...document.projectOrder, ...projects.map(({ id }) => id)],
    projects: [...document.projects, ...projects],
  };
}
