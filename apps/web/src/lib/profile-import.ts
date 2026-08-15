import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import type { CvDocument } from "~/lib/crypto/cv-document";
import { defaultEmploymentType } from "~/lib/types";

export type ImportedPosition = Omit<PositionData, "id">;
export type ImportedEducation = Omit<EducationData, "id">;
export type ImportedCertification = Omit<CertificationData, "id">;
export type ImportedProject = Omit<ProjectData, "id">;

export interface ProfileImportData {
  certifications: ImportedCertification[];
  educations: ImportedEducation[];
  positions: ImportedPosition[];
  profile: ProfileData | null;
  projects: ImportedProject[];
}

export interface ProfileImportDraft extends ProfileImportData {
  warnings: { skippedSections: number };
}

export type ProfileImportErrorCode = "file_too_large" | "invalid_file" | "no_supported_data";

export class ProfileImportError extends Error {
  constructor(readonly code: ProfileImportErrorCode) {
    super(code);
    this.name = "ProfileImportError";
  }
}

const maximumFileBytes = 15 * 1024 * 1024;
const maximumTextLength = 500_000;

type SectionKind = "certifications" | "education" | "experience" | "profile" | "projects";

const sectionNames: Readonly<Record<SectionKind, readonly string[]>> = {
  certifications: [
    "certifications",
    "licenses & certifications",
    "licenses and certifications",
    "자격증",
    "자격 및 수상",
    "資格",
    "資格・認定",
    "证书",
    "证照",
    "證書",
    "證照",
  ],
  education: ["education", "학력", "교육", "学歴", "教育", "教育经历", "教育經歷"],
  experience: [
    "experience",
    "work experience",
    "employment",
    "경력",
    "職歴",
    "工作经历",
    "工作经验",
    "工作經歷",
    "工作經驗",
  ],
  profile: [
    "summary",
    "profile",
    "about",
    "소개",
    "요약",
    "自己紹介",
    "概要",
    "个人简介",
    "个人概况",
    "個人簡介",
    "個人概況",
  ],
  projects: ["projects", "project experience", "프로젝트", "プロジェクト", "项目", "專案"],
};

const headingLookup = new Map(
  Object.entries(sectionNames).flatMap(([kind, names]) =>
    names.map((name) => [name.normalize("NFKC").toLocaleLowerCase("en"), kind as SectionKind]),
  ),
);

function cleanLine(value: string) {
  return value.replace(/^[\s\u2022·▪◦●○◆◇■□▶▷➤*-]+/, "").trim();
}

function cleanText(value: string | undefined, maximumLength: number) {
  const cleaned = value?.replace(/\r\n?/g, "\n").trim();
  return cleaned ? cleaned.slice(0, maximumLength) : null;
}

function normalizeHeading(value: string) {
  return cleanLine(value)
    .replace(/[:：]$/, "")
    .normalize("NFKC")
    .toLocaleLowerCase("en");
}

const monthNumbers: Readonly<Record<string, number>> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function month(value: string | undefined) {
  if (!value) return null;
  const named = /([a-z]+)\s+((?:19|20)\d{2})/i.exec(value);
  const namedMonth = named?.[1] ? monthNumbers[named[1].toLocaleLowerCase("en")] : null;
  if (namedMonth && named?.[2]) {
    return `${named[2]}-${String(namedMonth).padStart(2, "0")}`;
  }
  const numeric = /((?:19|20)\d{2})(?:\s*[년年./-]\s*(1[0-2]|0?[1-9])(?:\s*월)?)?/.exec(value);
  if (numeric) {
    return `${numeric[1]}-${String(Number(numeric[2] ?? 1)).padStart(2, "0")}`;
  }
  return null;
}

function dateRange(value: string) {
  const dates = value.match(
    /(?:19|20)\d{2}(?:\s*[년年./-]\s*(?:1[0-2]|0?[1-9])(?:\s*월)?)?|[a-z]+\s+(?:19|20)\d{2}/gi,
  );
  const startDate = month(dates?.[0]);
  if (!startDate) return null;
  const endDate = /present|current|now|현재|재직|現在|至今|迄今/i.test(value)
    ? null
    : month(dates?.[1]);
  return { endDate, startDate };
}

function splitBlocks(lines: readonly string[]) {
  const blocks: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) blocks.push(current);
      current = [];
      continue;
    }
    current.push(cleanLine(line));
  }
  if (current.length) blocks.push(current);
  return blocks.flatMap((block) => {
    if (block.length < 6) return [block];
    const ranges = block.flatMap((line, index) => (dateRange(line) ? [index] : []));
    if (ranges.length < 2) return [block];
    return ranges.map((rangeIndex, index) => {
      const previousRange = ranges[index - 1];
      const nextRange = ranges[index + 1];
      return block.slice(previousRange == null ? 0 : previousRange + 1, nextRange ?? block.length);
    });
  });
}

function withoutDateLine(block: readonly string[]) {
  const dateIndex = block.findIndex((line) => dateRange(line));
  const range = dateIndex >= 0 ? dateRange(block[dateIndex] ?? "") : null;
  return {
    lines: block.filter((_, index) => index !== dateIndex).filter(Boolean),
    range,
  };
}

export function parseResumeText(text: string): ProfileImportDraft {
  const normalized = text.replace(/\r\n?/g, "\n").slice(0, maximumTextLength);
  const sections = new Map<SectionKind, string[]>();
  let active: SectionKind | null = null;
  let skippedSections = 0;

  for (const rawLine of normalized.split("\n")) {
    const heading = headingLookup.get(normalizeHeading(rawLine));
    if (heading) {
      active = heading;
      if (!sections.has(heading)) sections.set(heading, []);
      continue;
    }
    if (active) sections.get(active)?.push(rawLine);
  }

  const positions = splitBlocks(sections.get("experience") ?? []).flatMap<ImportedPosition>(
    (block) => {
      const { lines, range } = withoutDateLine(block);
      if (!range || lines.length < 2) {
        if (block.some(Boolean)) skippedSections += 1;
        return [];
      }
      const [company, role, ...description] = lines;
      if (!company || !role) return [];
      return [
        {
          company: company.slice(0, 200),
          description: cleanText(description.join("\n"), 10_000),
          employmentType: defaultEmploymentType,
          endDate: range.endDate,
          location: null,
          role: role.slice(0, 200),
          showInCv: true,
          startDate: range.startDate,
        },
      ];
    },
  );

  const educations = splitBlocks(sections.get("education") ?? []).flatMap<ImportedEducation>(
    (block) => {
      const { lines, range } = withoutDateLine(block);
      const [institution, degree, ...description] = lines;
      if (!institution) return [];
      return [
        {
          degree: cleanText(degree, 200),
          description: cleanText(description.join("\n"), 10_000),
          endDate: range?.endDate ?? null,
          fieldOfStudy: null,
          institution: institution.slice(0, 200),
          location: null,
          showInCv: true,
          startDate: range?.startDate ?? null,
        },
      ];
    },
  );

  const projects = splitBlocks(sections.get("projects") ?? []).flatMap<ImportedProject>((block) => {
    const { lines, range } = withoutDateLine(block);
    const [title, ...description] = lines;
    if (!title) return [];
    return [
      {
        description: cleanText(description.join("\n"), 10_000),
        endDate: range?.endDate ?? null,
        kind: null,
        showInCv: true,
        startDate: range?.startDate ?? null,
        tags: [],
        title: title.slice(0, 200),
        url: null,
      },
    ];
  });

  const certifications = splitBlocks(
    sections.get("certifications") ?? [],
  ).flatMap<ImportedCertification>((block) => {
    const { lines, range } = withoutDateLine(block);
    const [name, issuer] = lines;
    if (!name || !issuer) return [];
    return [
      {
        credentialId: null,
        endDate: range?.endDate ?? null,
        issuer: issuer.slice(0, 200),
        name: name.slice(0, 200),
        showInCv: true,
        startDate: range?.startDate ?? null,
        url: null,
      },
    ];
  });

  const bio = cleanText(
    (sections.get("profile") ?? []).map(cleanLine).filter(Boolean).join("\n"),
    10_000,
  );
  const profile = bio ? { bio, links: [] } : null;

  if (
    positions.length === 0 &&
    educations.length === 0 &&
    certifications.length === 0 &&
    projects.length === 0 &&
    !profile
  ) {
    throw new ProfileImportError("no_supported_data");
  }

  return {
    certifications,
    educations,
    positions,
    profile,
    projects,
    warnings: { skippedSections },
  };
}

async function extractPdfText(file: File) {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  GlobalWorkerOptions.workerSrc = workerUrl;
  const loadingTask = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const document = await loadingTask.promise;
  const pages = await Promise.all(
    Array.from({ length: document.numPages }, async (_, index) => {
      const page = await document.getPage(index + 1);
      const content = await page.getTextContent();
      let pageText = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        pageText += item.str;
        pageText += item.hasEOL ? "\n" : " ";
      }
      return pageText.trim();
    }),
  );
  await loadingTask.destroy();
  return pages.join("\n\n");
}

async function extractDocxText(file: File) {
  const { strFromU8, unzip } = await import("fflate");
  const buffer = await file.arrayBuffer();
  const documentXml = await new Promise<Uint8Array>((resolve, reject) => {
    unzip(
      new Uint8Array(buffer),
      {
        filter: (entry) =>
          entry.name === "word/document.xml" && entry.originalSize <= maximumTextLength * 10,
      },
      (error, entries) => {
        const document = entries["word/document.xml"];
        if (error || !document) reject(new ProfileImportError("invalid_file"));
        else resolve(document);
      },
    );
  });
  const xml = strFromU8(documentXml);
  if (!/<w:document[\s>]/.test(xml) || !/<w:body[\s>]/.test(xml)) {
    throw new ProfileImportError("invalid_file");
  }
  return xml
    .replace(/<w:tab\b[^>]*\/?\s*>/g, "\t")
    .replace(/<w:br\b[^>]*\/?\s*>/g, "\n")
    .replace(/<\/w:p\s*>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([\da-f]+);/gi, (_, value: string) =>
      String.fromCodePoint(Number.parseInt(value, 16)),
    )
    .replace(/&#(\d+);/g, (_, value: string) => String.fromCodePoint(Number(value)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

export async function parseResumeFile(file: File) {
  if (file.size === 0 || file.size > maximumFileBytes) {
    throw new ProfileImportError(file.size > maximumFileBytes ? "file_too_large" : "invalid_file");
  }
  const extension = file.name.split(".").at(-1)?.toLocaleLowerCase("en");
  try {
    const text =
      extension === "pdf"
        ? await extractPdfText(file)
        : extension === "docx"
          ? await extractDocxText(file)
          : null;
    if (text == null) throw new ProfileImportError("invalid_file");
    return parseResumeText(text);
  } catch (error) {
    if (error instanceof ProfileImportError) throw error;
    throw new ProfileImportError("invalid_file");
  }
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
  return imported.flatMap<Stored>((item) => {
    const nextKey = key(item);
    if (seen.has(nextKey)) return [];
    seen.add(nextKey);
    return [create(item, createId())];
  });
}

export function mergeProfileImportIntoDocument(
  document: CvDocument,
  imported: ProfileImportData,
  createId: () => string = () => crypto.randomUUID(),
): CvDocument {
  const positions = appendUnique({
    create: (item, id) => ({ ...item, id }),
    createId,
    existing: document.positions,
    imported: imported.positions,
    key: (item) => itemKey([item.company, item.role, item.startDate, item.endDate]),
  });
  const educations = appendUnique({
    create: (item, id) => ({ ...item, id }),
    createId,
    existing: document.educations ?? [],
    imported: imported.educations,
    key: (item) =>
      itemKey([item.institution, item.degree, item.fieldOfStudy, item.startDate, item.endDate]),
  });
  const certifications = appendUnique({
    create: (item, id) => ({ ...item, id }),
    createId,
    existing: document.certifications ?? [],
    imported: imported.certifications,
    key: (item) => itemKey([item.name, item.issuer, item.credentialId]),
  });
  const projects = appendUnique({
    create: (item, id) => ({ ...item, id }),
    createId,
    existing: document.projects,
    imported: imported.projects,
    key: (item) => itemKey([item.title, item.url, item.startDate]),
  });
  const currentProfile = document.profile ?? {};
  const importedProfile = imported.profile ?? {};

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
    profile: imported.profile
      ? {
          ...currentProfile,
          bio: currentProfile.bio || importedProfile.bio || null,
          links: currentProfile.links ?? [],
        }
      : document.profile,
    projectOrder: [...document.projectOrder, ...projects.map(({ id }) => id)],
    projects: [...document.projects, ...projects],
  };
}
