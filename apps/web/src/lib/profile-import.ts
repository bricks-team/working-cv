import type {
  CertificationData,
  EducationData,
  EmploymentType,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import type { CvDocument } from "~/lib/cv-document";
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
  education: ["education", "학력", "학력·교육", "교육", "学歴", "教育", "教育经历", "教育經歷"],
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

function repairWrappedYears(lines: readonly string[]) {
  return lines.reduce<string[]>((result, line) => {
    const current = line.trim();
    const previous = result.at(-1);
    if (
      previous &&
      /(?:19|20)\d{2}$/.test(previous) &&
      /^[년年]\s*(?:1[0-2]|0?[1-9])\s*월?/.test(current)
    ) {
      result[result.length - 1] = `${previous}${current}`;
    } else if (current && !/^Page\s+\d+\s+of\s+\d+$/i.test(current)) {
      result.push(current);
    }
    return result;
  }, []);
}

function joinLinkedInDescription(lines: readonly string[]) {
  return cleanText(
    lines
      .reduce<string[]>((paragraphs, line) => {
        const current = line.trim();
        if (!current) return paragraphs;
        const previous = paragraphs.at(-1);
        if (!previous || /^[-•]/.test(current) || !/^[-•]/.test(previous)) {
          paragraphs.push(current);
          return paragraphs;
        }
        paragraphs[paragraphs.length - 1] =
          `${previous}${/[-/]$/.test(previous) ? "" : " "}${current}`;
        return paragraphs;
      }, [])
      .join("\n"),
    10_000,
  );
}

function linkedInDateIndexes(lines: readonly string[]) {
  return lines.flatMap((line, index) =>
    dateRange(line) && /[-–—]|present|current|now|현재|재직|現在|至今|迄今/i.test(line)
      ? [index]
      : [],
  );
}

function parseLinkedInPositions(lines: readonly string[]) {
  const dates = linkedInDateIndexes(lines);
  return dates.flatMap<ImportedPosition>((dateIndex, index) => {
    const nextDateIndex = dates[index + 1];
    const startIndex = Math.max(0, dateIndex - 2);
    const endIndex =
      nextDateIndex == null ? lines.length : Math.max(dateIndex + 1, nextDateIndex - 2);
    const company = lines[startIndex];
    const role = lines[startIndex + 1];
    const range = dateRange(lines[dateIndex] ?? "");
    if (!company || !role || !range) return [];
    const details = lines.slice(dateIndex + 1, endIndex);
    const [location, ...description] = details;
    return [
      {
        company: company.slice(0, 200),
        description: joinLinkedInDescription(description),
        employmentType: defaultEmploymentType,
        endDate: range.endDate,
        location: cleanText(location, 200),
        role: role.slice(0, 200),
        showInCv: true,
        startDate: range.startDate,
      },
    ];
  });
}

function parseLinkedInEducations(lines: readonly string[]) {
  const dates = linkedInDateIndexes(lines);
  return dates.flatMap<ImportedEducation>((dateIndex, index) => {
    const dateLine = lines[dateIndex] ?? "";
    const dateStart = dateLine.search(/(?:19|20)\d{2}|[a-z]+\s+(?:19|20)\d{2}/i);
    const academicText = dateStart < 0 ? "" : dateLine.slice(0, dateStart).replace(/[·(\s]+$/, "");
    const institutionIndex = academicText ? dateIndex - 1 : dateIndex - 2;
    const institution = lines[institutionIndex];
    const academic = academicText || lines[dateIndex - 1] || "";
    const [degree, ...fieldOfStudy] = academic.split(",").map((value) => value.trim());
    const range = dateRange(dateLine);
    const nextDateIndex = dates[index + 1];
    const endIndex =
      nextDateIndex == null ? lines.length : Math.max(dateIndex + 1, nextDateIndex - 1);
    if (!institution || !range) return [];
    return [
      {
        degree: cleanText(degree, 200),
        description: cleanText(lines.slice(dateIndex + 1, endIndex).join("\n"), 10_000),
        endDate: range.endDate,
        fieldOfStudy: cleanText(fieldOfStudy.join(", "), 200),
        institution: institution.slice(0, 200),
        location: null,
        showInCv: true,
        startDate: range.startDate,
      },
    ];
  });
}

function normalizeImportedUrl(value: string) {
  const trimmed = value.trim().replace(/[),.;]+$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function parseLinkedInContact(sidebarText: string) {
  const lines = repairWrappedYears(sidebarText.replace(/\r\n?/g, "\n").split("\n"));
  const links: NonNullable<ProfileData["links"]> = [];
  let website: string | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const urlMatch = /(?:https?:\/\/|www\.)[^\s(]+/i.exec(line);
    if (!urlMatch) continue;
    const nextLine = lines[index + 1] ?? "";
    const label = /\(([^)]+)\)/.exec(line)?.[1] ?? /^\(([^)]+)\)$/.exec(nextLine)?.[1];
    const url = normalizeImportedUrl(urlMatch[0]);
    if (/personal/i.test(label ?? "")) {
      website = url;
      continue;
    }
    links.push({ label: label || new URL(url).hostname.replace(/^www\./, ""), url });
  }

  return { links, website };
}

export function parseLinkedInResumeText({
  main,
  sidebar,
}: {
  main: string;
  sidebar: string;
}): ProfileImportDraft {
  const lines = repairWrappedYears(main.replace(/\r\n?/g, "\n").split("\n"));
  const sections = new Map<SectionKind, string[]>();
  const profileHeader: string[] = [];
  let active: SectionKind | null = null;

  for (const line of lines) {
    const heading = headingLookup.get(normalizeHeading(line));
    if (heading) {
      active = heading;
      if (!sections.has(heading)) sections.set(heading, []);
    } else if (active) {
      sections.get(active)?.push(line);
    } else {
      profileHeader.push(line);
    }
  }

  const positions = parseLinkedInPositions(sections.get("experience") ?? []);
  const educations = parseLinkedInEducations(sections.get("education") ?? []);
  const { links, website } = parseLinkedInContact(sidebar);
  const bio = cleanText((sections.get("profile") ?? []).join("\n"), 10_000);
  const [displayName, headline, location] = profileHeader;
  const profile = displayName
    ? {
        bio,
        displayName: cleanText(displayName, 200),
        headline: cleanText(headline, 200),
        links,
        location: cleanText(location, 200),
        website,
      }
    : null;

  if (!profile && positions.length === 0 && educations.length === 0) {
    throw new ProfileImportError("no_supported_data");
  }

  return {
    certifications: [],
    educations,
    positions,
    profile,
    projects: [],
    warnings: { skippedSections: 0 },
  };
}

interface PositionedPdfText {
  fontName: string;
  height: number;
  str: string;
  x: number;
  y: number;
}

interface PdfLink {
  label: string;
  url: string;
  y: number;
}

interface WorkingCvPdfPage {
  height: number;
  items: PositionedPdfText[];
  links: PdfLink[];
  width: number;
}

const employmentTypeLabels: Readonly<Record<string, EmploymentType>> = {
  apprenticeship: "apprenticeship",
  contract: "contract",
  freelance: "freelance",
  "full-time": "full-time",
  internship: "internship",
  "part-time": "part-time",
  seasonal: "seasonal",
  "self-employed": "self-employed",
  계약직: "contract",
  계절직: "seasonal",
  견습직: "apprenticeship",
  인턴십: "internship",
  자영업: "self-employed",
  정규직: "full-time",
  파트타임: "part-time",
  프리랜서: "freelance",
};

function groupedPdfRows(items: readonly PositionedPdfText[]) {
  const rows = new Map<number, PositionedPdfText[]>();
  for (const item of items) {
    const key = Math.round(item.y * 2) / 2;
    const row = rows.get(key) ?? [];
    row.push(item);
    rows.set(key, row);
  }
  return [...rows.entries()]
    .toSorted(([first], [second]) => second - first)
    .map(([y, row]) => ({
      items: row.toSorted((first, second) => first.x - second.x),
      text: row
        .toSorted((first, second) => first.x - second.x)
        .map(({ str }) => str)
        .join("")
        .trim(),
      y,
    }))
    .filter(({ text }) => text);
}

function workingCvDescription(
  items: readonly PositionedPdfText[],
  boldFontNames: ReadonlySet<string>,
) {
  const lines = groupedPdfRows(items).reduce<string[]>((result, row) => {
    const bullet = row.items[0]?.str.trim() === "•";
    const fragments = row.items
      .filter(({ str }) => str.trim() && str.trim() !== "•")
      .map(({ fontName, str }) => {
        const text = str.trim();
        return boldFontNames.has(fontName) ? `**${text}**` : text;
      });
    const line = fragments.join(" ");
    if (!line) return result;
    if (bullet) {
      result.push(`- ${line}`);
    } else if (row.items[0] && row.items[0].x > 165 && result.at(-1)?.startsWith("- ")) {
      result[result.length - 1] = `${result.at(-1)} ${line}`;
    } else {
      result.push(line);
    }
    return result;
  }, []);
  return cleanText(lines.join("\n"), 10_000);
}

function workingCvRecords(
  items: readonly PositionedPdfText[],
  splitX: number,
  sectionBottom: number,
) {
  const dateItems = items
    .filter(({ str, x }) => x < splitX && dateRange(str))
    .toSorted((first, second) => second.y - first.y);
  return dateItems.map((dateItem, index) => {
    const nextDate = dateItems[index + 1];
    const bottom = nextDate ? nextDate.y + 6 : sectionBottom;
    return {
      left: items.filter(({ x, y }) => x < splitX && y <= dateItem.y + 6 && y > bottom),
      main: items.filter(({ x, y }) => x >= splitX && y <= dateItem.y + 6 && y > bottom),
      range: dateRange(dateItem.str),
    };
  });
}

function workingCvLocation(items: readonly PositionedPdfText[]) {
  const rows = groupedPdfRows(items).map(({ text }) => text);
  return cleanText(
    rows.find((line) => !dateRange(line) && !/^\([^)]+\)$/.test(line)),
    200,
  );
}

function workingCvEmployment(value: string | undefined) {
  return employmentTypeLabels[value?.trim().toLocaleLowerCase("en") ?? ""] ?? defaultEmploymentType;
}

export function parseWorkingCvPdfPages(pages: readonly WorkingCvPdfPage[]): ProfileImportDraft {
  const firstPage = pages[0];
  if (!firstPage) throw new ProfileImportError("no_supported_data");
  const totalPages = pages.length;
  const items = pages.flatMap((page, index) =>
    page.items.map((item) => ({
      ...item,
      xRatio: item.x / page.width,
      y: (totalPages - index - 1) * 10_000 + item.y,
    })),
  );
  const links = pages.flatMap((page, index) =>
    page.links.map((link) => ({
      ...link,
      y: (totalPages - index - 1) * 10_000 + link.y,
    })),
  );
  const sectionHeadings = items
    .flatMap((item) => {
      const kind = headingLookup.get(normalizeHeading(item.str));
      return kind && item.xRatio < 0.3 ? [{ ...item, kind }] : [];
    })
    .toSorted((first, second) => second.y - first.y);
  const boldFontNames = new Set(sectionHeadings.map(({ fontName }) => fontName));

  const sectionItems = (kind: SectionKind) => {
    const headingIndex = sectionHeadings.findIndex((heading) => heading.kind === kind);
    const heading = sectionHeadings[headingIndex];
    if (!heading) return { bottom: Number.NEGATIVE_INFINITY, items: [] };
    const nextHeading = sectionHeadings[headingIndex + 1];
    const bottom = nextHeading?.y ?? Number.NEGATIVE_INFINITY;
    return {
      bottom,
      items: items.filter(({ y }) => y < heading.y - 2 && y > bottom),
    };
  };

  const experience = sectionItems("experience");
  const positions = workingCvRecords(
    experience.items,
    firstPage.width * 0.24,
    experience.bottom,
  ).flatMap<ImportedPosition>(({ left, main, range }) => {
    const rows = groupedPdfRows(main);
    const company = rows[0]?.text;
    const roleLine = rows[1]?.text;
    if (!company || !roleLine || !range) return [];
    const [role, employmentType] = roleLine.split("·").map((value) => value.trim());
    if (!role) return [];
    const descriptionY = rows[1]?.y ?? Number.POSITIVE_INFINITY;
    return [
      {
        company: company.slice(0, 200),
        description: workingCvDescription(
          main.filter(({ y }) => y < descriptionY - 2),
          boldFontNames,
        ),
        employmentType: workingCvEmployment(employmentType),
        endDate: range.endDate,
        location: workingCvLocation(left),
        role: role.slice(0, 200),
        showInCv: true,
        startDate: range.startDate,
      },
    ];
  });

  const education = sectionItems("education");
  const educations = workingCvRecords(
    education.items,
    firstPage.width * 0.24,
    education.bottom,
  ).flatMap<ImportedEducation>(({ left, main, range }) => {
    const rows = groupedPdfRows(main);
    const institutionRow = rows[0];
    const institution = institutionRow?.text;
    if (!institution || !range) return [];
    const [degree, fieldOfStudy] = (rows[1]?.text ?? "").split("·").map((value) => value.trim());
    const descriptionY = rows[1]?.y ?? institutionRow.y;
    return [
      {
        degree: cleanText(degree, 200),
        description: workingCvDescription(
          main.filter(({ y }) => y < descriptionY - 2),
          boldFontNames,
        ),
        endDate: range.endDate,
        fieldOfStudy: cleanText(fieldOfStudy, 200),
        institution: institution.slice(0, 200),
        location: workingCvLocation(left),
        showInCv: true,
        startDate: range.startDate,
      },
    ];
  });

  const projectSection = sectionItems("projects");
  const projects = workingCvRecords(
    projectSection.items,
    firstPage.width * 0.24,
    projectSection.bottom,
  ).flatMap<ImportedProject>(({ left, main, range }) => {
    const rows = groupedPdfRows(main);
    const title = rows[0]?.text;
    if (!title || !range) return [];
    const url = links.find((link) => link.label === title)?.url ?? null;
    const kind = groupedPdfRows(left)
      .map(({ text }) => text)
      .find((line) => !dateRange(line) && !/^\([^)]+\)$/.test(line));
    return [
      {
        description: workingCvDescription(
          main.filter(({ y }) => y < (rows[0]?.y ?? Number.POSITIVE_INFINITY) - 2),
          boldFontNames,
        ),
        endDate: range.endDate,
        kind: cleanText(kind, 100),
        showInCv: true,
        startDate: range.startDate,
        tags: [],
        title: title.slice(0, 200),
        url,
      },
    ];
  });

  const firstHeadingY = sectionHeadings[0]?.y ?? Number.NEGATIVE_INFINITY;
  const profileItems = items.filter(({ y }) => y > firstHeadingY);
  const displayNameItem = profileItems.toSorted((first, second) => second.height - first.height)[0];
  const headlineItem = profileItems
    .filter(({ x, y }) => displayNameItem && x >= displayNameItem.x - 2 && y < displayNameItem.y)
    .toSorted((first, second) => second.y - first.y)[0];
  const profileLinks = links.filter(({ y }) => y > firstHeadingY);
  const websiteLink = profileLinks[0];
  const excluded = new Set([
    displayNameItem?.str,
    headlineItem?.str,
    ...profileLinks.map(({ label }) => label),
  ]);
  const profileRows = groupedPdfRows(profileItems)
    .map(({ text }) => text)
    .filter((text) => !excluded.has(text));
  const locationIndex = profileRows.findIndex((line) =>
    /,|대한민국|한국|korea|seoul|서울|東京|日本|中国|中國/i.test(line),
  );
  const location = locationIndex >= 0 ? profileRows[locationIndex] : undefined;
  const bio = profileRows.filter((_, index) => index !== locationIndex).join("\n");
  const profile = displayNameItem
    ? {
        bio: cleanText(bio, 10_000),
        displayName: cleanText(displayNameItem.str, 200),
        headline: cleanText(headlineItem?.str, 200),
        links: profileLinks.slice(1).map(({ label, url }) => ({ label, url })),
        location: cleanText(location, 200),
        website: websiteLink?.url ?? null,
      }
    : null;

  if (!profile && positions.length === 0 && educations.length === 0 && projects.length === 0) {
    throw new ProfileImportError("no_supported_data");
  }

  return {
    certifications: [],
    educations,
    positions,
    profile,
    projects,
    warnings: { skippedSections: 0 },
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

function pdfColumnLines(
  items: readonly { str: string; transform: readonly number[]; width: number }[],
  pageWidth: number,
  column: "main" | "sidebar",
) {
  const splitX = pageWidth / 3;
  const rows = new Map<number, Array<{ str: string; x: number }>>();
  for (const item of items) {
    const x = item.transform[4] ?? 0;
    const y = item.transform[5] ?? 0;
    if ((column === "sidebar" && x >= splitX) || (column === "main" && x < splitX)) continue;
    const row = Math.round(y * 2) / 2;
    const current = rows.get(row) ?? [];
    current.push({ str: item.str, x });
    rows.set(row, current);
  }
  return [...rows.entries()]
    .toSorted(([first], [second]) => second - first)
    .map(([, row]) =>
      row
        .toSorted((first, second) => first.x - second.x)
        .map(({ str }) => str)
        .join("")
        .trim(),
    )
    .filter(Boolean)
    .join("\n");
}

async function extractPdfText(file: File) {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  GlobalWorkerOptions.workerSrc = workerUrl;
  const loadingTask = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const document = await loadingTask.promise;
  const metadata = await document.getMetadata();
  const info = metadata.info as { Author?: unknown; Creator?: unknown; Subject?: unknown };
  const isLinkedIn =
    typeof info.Author === "string" && info.Author.toLocaleLowerCase("en") === "linkedin";
  const isWorkingCv =
    typeof info.Creator === "string" &&
    info.Creator.toLocaleLowerCase("en") === "react-pdf" &&
    info.Subject === "Curriculum vitae";
  const pages = await Promise.all(
    Array.from({ length: document.numPages }, async (_, index) => {
      const page = await document.getPage(index + 1);
      const [content, annotations] = await Promise.all([
        page.getTextContent(),
        isWorkingCv ? page.getAnnotations() : Promise.resolve([]),
      ]);
      let pageText = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        pageText += item.str;
        pageText += item.hasEOL ? "\n" : " ";
      }
      const items = content.items.flatMap((item) =>
        "str" in item ? [{ str: item.str, transform: item.transform, width: item.width }] : [],
      );
      return {
        linkedIn: isLinkedIn
          ? {
              main: pdfColumnLines(items, page.view[2] ?? 0, "main"),
              sidebar: pdfColumnLines(items, page.view[2] ?? 0, "sidebar"),
            }
          : null,
        text: pageText.trim(),
        workingCv: isWorkingCv
          ? {
              height: page.view[3] ?? 0,
              items: content.items.flatMap((item) =>
                "str" in item && item.str.trim()
                  ? [
                      {
                        fontName: item.fontName,
                        height: item.height,
                        str: item.str,
                        x: item.transform[4] ?? 0,
                        y: item.transform[5] ?? 0,
                      },
                    ]
                  : [],
              ),
              links: annotations.flatMap((annotation) => {
                const candidate = annotation as {
                  overlaidText?: unknown;
                  rect?: unknown;
                  unsafeUrl?: unknown;
                  url?: unknown;
                };
                const url =
                  typeof candidate.url === "string"
                    ? candidate.url
                    : typeof candidate.unsafeUrl === "string"
                      ? candidate.unsafeUrl
                      : null;
                const rect = Array.isArray(candidate.rect) ? candidate.rect : null;
                return url && typeof candidate.overlaidText === "string" && rect
                  ? [
                      {
                        label: candidate.overlaidText,
                        url,
                        y: typeof rect[1] === "number" ? rect[1] : 0,
                      },
                    ]
                  : [];
              }),
              width: page.view[2] ?? 0,
            }
          : null,
      };
    }),
  );
  await loadingTask.destroy();
  return {
    linkedIn: isLinkedIn
      ? {
          main: pages.map(({ linkedIn }) => linkedIn?.main ?? "").join("\n"),
          sidebar: pages.map(({ linkedIn }) => linkedIn?.sidebar ?? "").join("\n"),
        }
      : null,
    text: pages.map(({ text }) => text).join("\n\n"),
    workingCv: isWorkingCv
      ? pages.flatMap(({ workingCv }) => (workingCv ? [workingCv] : []))
      : null,
  };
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
    if (extension === "pdf") {
      const extracted = await extractPdfText(file);
      if (extracted.linkedIn) return parseLinkedInResumeText(extracted.linkedIn);
      if (extracted.workingCv) return parseWorkingCvPdfPages(extracted.workingCv);
      return parseResumeText(extracted.text);
    }
    if (extension === "docx") return parseResumeText(await extractDocxText(file));
    throw new ProfileImportError("invalid_file");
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
  const profileLinks = [...(currentProfile.links ?? [])];
  const profileLinkUrls = new Set(profileLinks.map(({ url }) => itemKey([url])));
  for (const link of importedProfile.links ?? []) {
    const key = itemKey([link.url]);
    if (profileLinkUrls.has(key)) continue;
    profileLinkUrls.add(key);
    profileLinks.push(link);
  }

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
          address: currentProfile.address || importedProfile.address || null,
          bio: currentProfile.bio || importedProfile.bio || null,
          displayName: currentProfile.displayName || importedProfile.displayName || null,
          headline: currentProfile.headline || importedProfile.headline || null,
          links: profileLinks,
          location: currentProfile.location || importedProfile.location || null,
          phone: currentProfile.phone || importedProfile.phone || null,
          website: currentProfile.website || importedProfile.website || null,
        }
      : document.profile,
    projectOrder: [...document.projectOrder, ...projects.map(({ id }) => id)],
    projects: [...document.projects, ...projects],
  };
}
