import {
  type CvCertification,
  type CvEducation,
  type EmploymentType,
  type CvPosition,
  type CvProfile,
  type CvProject,
  cvContactLocationMaxLength,
  defaultEmploymentType,
} from "@working-cv/cv-document";
import { maxBy } from "es-toolkit";
import type { PDFPageProxy } from "pdfjs-dist";

type ImportedPosition = Omit<CvPosition, "id">;
type ImportedEducation = Omit<CvEducation, "id">;
type ImportedCertification = Omit<CvCertification, "id">;
export type ImportedProject = Omit<CvProject, "id">;

export interface ProfileImportData {
  certifications: ImportedCertification[];
  educations: ImportedEducation[];
  positions: ImportedPosition[];
  profile: CvProfile | null;
  projects: ImportedProject[];
}

export interface ProfileImportDraft extends ProfileImportData {
  warnings: { skippedSections: number };
}

type ProfileImportErrorCode = "file_too_large" | "invalid_file" | "no_supported_data";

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
  education: [
    "education",
    "학력",
    "학력·교육",
    "교육",
    "学歴",
    "教育",
    "教育经历",
    "教育經歷",
    "學歷與進修",
  ],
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

const workingCvHeadingLookup = new Map<string, SectionKind | "unimported">(headingLookup);
for (const heading of [
  "certifications & training",
  "자격·수료",
  "資格・研修",
  "证书与培训",
  "證照與訓練",
  "open source",
  "오픈소스",
  "オープンソース",
  "开源",
  "開放原始碼",
  "papers",
  "논문",
  "論文",
  "论文",
  "awards",
  "수상 경력",
  "受賞歴",
  "获奖经历",
  "得獎經歷",
]) {
  workingCvHeadingLookup.set(heading, "unimported");
}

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

const monthNumbers = new Map(
  Object.entries({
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
  }),
);

function month(match: RegExpMatchArray | undefined) {
  const { year, monthName, monthNumber } = match?.groups ?? {};
  if (!year) return null;
  const number = monthNumber ?? monthNumbers.get(monthName?.toLowerCase() ?? "") ?? 1;
  return `${year}-${String(number).padStart(2, "0")}`;
}

function dateRange(value: string) {
  const [start, end] = value.matchAll(
    /(?:(?<monthName>[a-z]+)\s+)?(?<year>(?:19|20)\d{2})(?:\s*[년年./-]\s*(?<monthNumber>1[0-2]|0?[1-9])(?!\d)(?:\s*월)?)?/gi,
  );
  const startDate = month(start);
  if (!startDate) return null;
  const endDate = /present|current|now|현재|재직|現在|至今|迄今/i.test(value) ? null : month(end);
  return { endDate, startDate };
}

const locationPrefix = /^(?:location|위치|근무지|勤務地|地點|地点)\s*[:：]\s*/i;

function isLocationLine(line: string) {
  return (
    locationPrefix.test(line) ||
    /^(?:remote|hybrid|on[- ]site|재택|원격|リモート|远程|遠端)$/i.test(line) ||
    /^[\p{L}\p{M}. -]+[,，]\s*[\p{L}\p{M}. -]+$/u.test(line)
  );
}

function recordDateRange(line: string) {
  const dateText = line.replace(/^(?:dates?|기간|期間|时间|時間)\s*[:：]\s*/i, "");
  const [firstWord] = dateText.toLowerCase().split(/[.\s]+/, 1);
  if (!/^(?:19|20)\d{2}/.test(dateText) && !monthNumbers.has(firstWord ?? "")) return null;
  return dateRange(dateText);
}

function sectionBlocks(
  sections: ReadonlyMap<SectionKind, string[]>,
  section: Exclude<SectionKind, "profile">,
) {
  const blocks: string[][] = [];
  let current: string[] = [];
  for (const line of sections.get(section) ?? []) {
    if (!line.trim()) {
      if (current.length) blocks.push(current);
      current = [];
      continue;
    }
    current.push(cleanLine(line));
  }
  if (current.length) blocks.push(current);
  return blocks.flatMap((block) => {
    const ranges = block.flatMap((line, index) => (recordDateRange(line) ? [index] : []));
    if (ranges.length < 2) return [block];
    const starts = ranges.map((dateIndex, index) => {
      if (index === 0) return 0;
      if (ranges[0] === 0) return dateIndex;
      const hasLocation =
        (section === "experience" || section === "education") &&
        isLocationLine(block[dateIndex - 1] ?? "");
      const headerLines = section === "projects" ? 1 : 2 + Number(hasLocation);
      return Math.max((ranges[index - 1] ?? -1) + 1, dateIndex - headerLines);
    });
    return starts.map((start, index) => block.slice(start, starts[index + 1]));
  });
}

function withoutDateLine(block: readonly string[], allowsLocation = false) {
  const dateIndex = block.findIndex((line) => recordDateRange(line));
  const range = dateIndex >= 0 ? recordDateRange(block[dateIndex] ?? "") : null;
  const locationIndex =
    allowsLocation && dateIndex === 3 && isLocationLine(block[2] ?? "") ? 2 : -1;
  return {
    lines: block
      .filter((_, index) => index !== dateIndex && index !== locationIndex)
      .filter(Boolean),
    location: cleanText(block[locationIndex]?.replace(locationPrefix, ""), 200),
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

function parseLinkedInContact(sidebarText: string) {
  const lines = repairWrappedYears(sidebarText.replace(/\r\n?/g, "\n").split("\n"));
  const links: NonNullable<CvProfile["links"]> = [];
  let website: string | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const matchedUrl = /(?<url>(?:https?:\/\/|www\.)[^\s(]+)/i.exec(line)?.groups?.url;
    if (!matchedUrl) continue;
    const trimmed = matchedUrl.replace(/[),.;]+$/, "");
    const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (url.length > 2048) continue;
    let hostname: string;
    try {
      hostname = new URL(url).hostname;
    } catch {
      continue;
    }
    const nextLine = lines[index + 1] ?? "";
    const label =
      /\((?<label>[^)]+)\)/.exec(line)?.groups?.label ??
      /^\((?<label>[^)]+)\)$/.exec(nextLine)?.groups?.label;
    if (/personal/i.test(label ?? "")) {
      website = url;
      continue;
    }
    links.push({ label: (label || hostname.replace(/^www\./, "")).slice(0, 160), url });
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
        displayName: cleanText(displayName, 160),
        headline: cleanText(headline, 160),
        links,
        contactLocation: cleanText(location, cvContactLocationMaxLength),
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

const employmentTypeLabels = new Map<string, EmploymentType>();
for (const [type, ...labels] of [
  ["apprenticeship", "견습직", "見習い", "学徒制", "學徒制"],
  ["contract", "계약직", "契約社員", "合同制", "約聘"],
  ["freelance", "프리랜서", "フリーランス", "自由职业", "自由接案"],
  ["full-time", "정규직", "正社員", "全职", "全職"],
  ["internship", "인턴십", "インターンシップ", "实习", "實習"],
  ["part-time", "파트타임", "パート・アルバイト", "兼职", "兼職"],
  ["seasonal", "계절직", "季節雇用", "季节性工作", "季節性工作"],
  ["self-employed", "자영업", "自営業", "个体经营", "自營工作者"],
] as const) {
  employmentTypeLabels.set(type, type);
  for (const label of labels) employmentTypeLabels.set(label, type);
}

function groupedPdfRows<T extends Pick<PositionedPdfText, "str" | "x" | "y">>(items: readonly T[]) {
  const rows = new Map<number, T[]>();
  for (const item of items) {
    const key = Math.round(item.y * 2) / 2;
    const row = rows.get(key) ?? [];
    row.push(item);
    rows.set(key, row);
  }
  return [...rows.entries()]
    .toSorted(([first], [second]) => second - first)
    .map(([y, row]) => {
      const sorted = row.toSorted((first, second) => first.x - second.x);
      return {
        items: sorted,
        text: sorted
          .map(({ str }) => str)
          .join("")
          .trim(),
        y,
      };
    })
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
  const records = items
    .flatMap<{
      y: number;
      left: PositionedPdfText[];
      main: PositionedPdfText[];
      range: NonNullable<ReturnType<typeof dateRange>>;
    }>(({ str, x, y }) => {
      const range = x < splitX ? dateRange(str) : null;
      return range ? [{ y, left: [], main: [], range }] : [];
    })
    .toSorted((first, second) => second.y - first.y);

  for (const item of items) {
    if (item.y <= sectionBottom) continue;
    let first = 0;
    let last = records.length;
    while (first < last) {
      const middle = first + Math.floor((last - first) / 2);
      const pivot = records[middle];
      if (pivot && item.y <= pivot.y + 6) first = middle + 1;
      else last = middle;
    }
    const record = records[first - 1];
    if (!record) continue;
    if (item.x < splitX) record.left.push(item);
    else if (item.x >= splitX) record.main.push(item);
  }
  return records;
}

function workingCvLocation(items: readonly PositionedPdfText[]) {
  const rows = groupedPdfRows(items).map(({ text }) => text);
  return cleanText(
    rows.find((line) => !dateRange(line) && !/^\([^)]+\)$/.test(line)),
    200,
  );
}

export function parseWorkingCvPdfPages(pages: readonly WorkingCvPdfPage[]): ProfileImportDraft {
  const firstPage = pages[0];
  if (!firstPage) throw new ProfileImportError("no_supported_data");
  const totalPages = pages.length;
  const metadataWidthRatio = 0.24;
  const items = pages.flatMap((page, index) =>
    page.items
      .map((item) => ({
        ...item,
        xRatio: item.x / page.width,
        y: (totalPages - index - 1) * 10_000 + item.y,
      }))
      .filter(
        ({ height, xRatio, y }) =>
          Number.isFinite(height) && Number.isFinite(xRatio) && Number.isFinite(y),
      ),
  );
  const links = pages.flatMap((page, index) =>
    page.links.map((link) => ({
      ...link,
      y: (totalPages - index - 1) * 10_000 + link.y,
    })),
  );
  const candidates = items.flatMap((item) => {
    if (!(item.xRatio < metadataWidthRatio)) return [];
    const kind = workingCvHeadingLookup.get(normalizeHeading(item.str));
    return kind ? [{ y: item.y, fontName: item.fontName, height: item.height, kind }] : [];
  });
  const knownHeadingHeights = new Set(
    candidates.filter(({ kind }) => kind !== "unimported").map(({ height }) => height),
  );
  const sectionHeadings = candidates
    .filter(
      ({ kind, height }) =>
        kind !== "unimported" || knownHeadingHeights.size === 0 || knownHeadingHeights.has(height),
    )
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
    firstPage.width * metadataWidthRatio,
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
        employmentType:
          employmentTypeLabels.get(employmentType?.toLowerCase() ?? "") ?? defaultEmploymentType,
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
    firstPage.width * metadataWidthRatio,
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
    firstPage.width * metadataWidthRatio,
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
  const displayNameItem = maxBy(profileItems, ({ height }) => height);
  const headlineItem = maxBy(
    profileItems.filter(
      ({ x, y }) => displayNameItem && x >= displayNameItem.x - 2 && y < displayNameItem.y,
    ),
    ({ y }) => y,
  );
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
        displayName: cleanText(displayNameItem.str, 160),
        headline: cleanText(headlineItem?.str, 160),
        links: profileLinks.slice(1).map(({ label, url }) => ({ label, url })),
        contactLocation: cleanText(location, cvContactLocationMaxLength),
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

  const positions = sectionBlocks(sections, "experience").flatMap<ImportedPosition>((block) => {
    const { lines, range, location } = withoutDateLine(block, true);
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
        location,
        role: role.slice(0, 200),
        showInCv: true,
        startDate: range.startDate,
      },
    ];
  });

  const educations = sectionBlocks(sections, "education").flatMap<ImportedEducation>((block) => {
    const { lines, range, location } = withoutDateLine(block, true);
    const [institution, degree, ...description] = lines;
    if (!institution) return [];
    return [
      {
        degree: cleanText(degree, 200),
        description: cleanText(description.join("\n"), 10_000),
        endDate: range?.endDate ?? null,
        fieldOfStudy: null,
        institution: institution.slice(0, 200),
        location,
        showInCv: true,
        startDate: range?.startDate ?? null,
      },
    ];
  });

  const projects = sectionBlocks(sections, "projects").flatMap<ImportedProject>((block) => {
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

  const certifications = sectionBlocks(sections, "certifications").flatMap<ImportedCertification>(
    (block) => {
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
    },
  );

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
  items: readonly { str: string; transform: readonly number[] }[],
  pageWidth: number,
  column: "main" | "sidebar",
) {
  const splitX = pageWidth / 3;
  const fragments = items.flatMap(({ str, transform }) => {
    const x = transform[4] ?? 0;
    if ((column === "sidebar" && x >= splitX) || (column === "main" && x < splitX)) return [];
    return [{ str, x, y: transform[5] ?? 0 }];
  });
  return groupedPdfRows(fragments)
    .map(({ text }) => text)
    .join("\n");
}

async function extractPdfText(file: File) {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  GlobalWorkerOptions.workerSrc = workerUrl;
  const loadingTask = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await loadingTask.promise;
    const { info } = await document.getMetadata();
    const readPages = <T>(read: (page: PDFPageProxy) => Promise<T>) =>
      Promise.all(
        Array.from({ length: document.numPages }, async (_, index) =>
          read(await document.getPage(index + 1)),
        ),
      );

    if (
      "Author" in info &&
      typeof info.Author === "string" &&
      info.Author.toLowerCase() === "linkedin"
    ) {
      const columns = await readPages(async (page) => {
        const items = (await page.getTextContent()).items.filter((item) => "str" in item);
        return {
          main: pdfColumnLines(items, page.view[2] ?? 0, "main"),
          sidebar: pdfColumnLines(items, page.view[2] ?? 0, "sidebar"),
        };
      });
      return {
        kind: "linkedin",
        main: columns.map(({ main }) => main).join("\n"),
        sidebar: columns.map(({ sidebar }) => sidebar).join("\n"),
      } as const;
    }
    if (
      "Creator" in info &&
      typeof info.Creator === "string" &&
      info.Creator.toLowerCase() === "react-pdf" &&
      "Subject" in info &&
      info.Subject === "Curriculum vitae"
    ) {
      const pages = await readPages(async (page) => {
        const [content, annotations] = await Promise.all([
          page.getTextContent(),
          page.getAnnotations(),
        ]);
        return {
          height: page.view[3] ?? 0,
          width: page.view[2] ?? 0,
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
            let url = null;
            if (typeof candidate.url === "string") url = candidate.url;
            else if (typeof candidate.unsafeUrl === "string") url = candidate.unsafeUrl;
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
        };
      });
      return { kind: "working-cv", pages } as const;
    }

    const pages = await readPages(async (page) => {
      let text = "";
      for (const item of (await page.getTextContent()).items) {
        if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
      }
      return text.trim();
    });
    return { kind: "text", text: pages.join("\n\n") } as const;
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocxText(file: File) {
  const [{ strFromU8, unzip }, { SaxesParser }] = await Promise.all([
    import("fflate"),
    import("saxes"),
  ]);
  const buffer = await file.arrayBuffer();
  const documentXml = await new Promise<Uint8Array>((resolve, reject) => {
    unzip(
      new Uint8Array(buffer),
      {
        filter: (entry) =>
          entry.name === "word/document.xml" && entry.originalSize <= maximumTextLength * 10,
      },
      (error, entries) => {
        const document = error ? undefined : entries["word/document.xml"];
        if (!document) reject(new ProfileImportError("invalid_file"));
        else resolve(document);
      },
    );
  });
  const parser = new SaxesParser({ xmlns: true });
  const elements: (string | null)[] = [];
  let wordNamespace: string | undefined;
  let hasBody = false;
  let text = "";
  parser.on("opentag", ({ local, uri }) => {
    if (!elements.length && local === "document" && uri) wordNamespace = uri;
    const parent = elements.at(-1);
    if (
      uri !== wordNamespace ||
      parent === null ||
      (parent === "document" && local !== "body") ||
      local === "del" ||
      local === "moveFrom"
    ) {
      elements.push(null);
      return;
    }
    if (parent === "document") hasBody = true;
    elements.push(local);
  });
  const appendText = (value: string) => {
    if (elements.at(-1) === "t") text += value;
  };
  parser.on("text", appendText);
  parser.on("cdata", appendText);
  parser.on("closetag", () => {
    const tag = elements.pop();
    if (tag === "tab" && elements.at(-1) === "r") text += "\t";
    if (tag === "br" || tag === "cr" || tag === "p") text += "\n";
  });
  parser.write(strFromU8(documentXml)).close();
  if (!hasBody) throw new ProfileImportError("invalid_file");
  return text;
}

export async function parseResumeFile(file: File) {
  if (file.size === 0 || file.size > maximumFileBytes) {
    throw new ProfileImportError(file.size > maximumFileBytes ? "file_too_large" : "invalid_file");
  }
  const extension = file.name.split(".").at(-1)?.toLocaleLowerCase("en");
  try {
    if (extension === "pdf") {
      const extracted = await extractPdfText(file);
      switch (extracted.kind) {
        case "linkedin":
          return parseLinkedInResumeText(extracted);
        case "working-cv":
          return parseWorkingCvPdfPages(extracted.pages);
        case "text":
          return parseResumeText(extracted.text);
      }
    }
    if (extension === "docx") return parseResumeText(await extractDocxText(file));
    throw new ProfileImportError("invalid_file");
  } catch (error) {
    if (error instanceof ProfileImportError) throw error;
    throw new ProfileImportError("invalid_file");
  }
}
