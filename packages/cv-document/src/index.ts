import { z } from "zod";

export const accountBackupMaxBytes = 160 * 1024 * 1024;

export const cvDocumentMaxBytes = 1_000_000;
export const cvContactLocationMaxLength = 662;
export const cvResumeLimit = 20;
export const cvResumeNameMaxLength = 80;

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

const identifier = z.string().min(1).max(128);
const shortText = z.string().max(500).nullish();
const description = z.string().max(50_000).nullish();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export function isCvLinkProtocol(protocol: string): boolean {
  return ["https:", "http:", "mailto:", "tel:"].includes(protocol);
}

const url = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      return isCvLinkProtocol(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use an HTTP, HTTPS, email, or telephone URL");

const cvAppearanceSchema = z.strictObject({
  backgroundColor: z.string().regex(/^#[0-9a-f]{6}$/i),
});
export type CvAppearance = z.infer<typeof cvAppearanceSchema>;
const cvLinkSchema = z.strictObject({ label: z.string().min(1).max(160), url });
export type CvLink = z.infer<typeof cvLinkSchema>;
const cvGalleryImageSchema = z.strictObject({
  height: z.number().int().min(1).max(1600),
  id: z.uuidv4(),
  width: z.number().int().min(1).max(1600),
});
export type CvGalleryImage = z.infer<typeof cvGalleryImageSchema>;
const images = z.array(cvGalleryImageSchema).max(3).optional();

const cvProfileSchema = z.strictObject({
  address: shortText,
  bio: description,
  contactLocation: z.string().max(cvContactLocationMaxLength).nullish(),
  displayName: z.string().max(160).nullish(),
  email: z.email().max(254).nullish(),
  headline: z.string().max(160).nullish(),
  links: z.array(cvLinkSchema).max(30).optional(),
  location: z.string().max(160).nullish(),
  phone: z.string().max(80).nullish(),
  showExperienceTimeline: z.boolean().optional(),
  website: url.nullish(),
});
export type CvProfile = z.infer<typeof cvProfileSchema>;

export function cvContactLocation(profile: CvProfile | null | undefined): string | null {
  if (!profile) return null;
  if (profile.contactLocation !== undefined) return profile.contactLocation?.trim() || null;
  const parts = [profile.location?.trim(), profile.address?.trim()].filter(Boolean);
  return [...new Set(parts)].join(", ") || null;
}

const cvPositionSchema = z.strictObject({
  company: z.string().min(1).max(500),
  companyId: identifier.optional(),
  description,
  endDate: month.nullish(),
  employmentType: z.enum(employmentTypes),
  id: identifier,
  images,
  location: shortText,
  role: z.string().min(1).max(500),
  showInCv: z.boolean(),
  startDate: month.nullish(),
});
export type CvPosition = z.infer<typeof cvPositionSchema>;
const cvEducationSchema = z.strictObject({
  degree: shortText,
  description,
  endDate: month.nullish(),
  fieldOfStudy: shortText,
  doubleMajor: shortText,
  id: identifier,
  institution: z.string().min(1).max(500),
  institutionId: identifier.optional(),
  location: shortText,
  showInCv: z.boolean(),
  startDate: month.nullish(),
});
export type CvEducation = z.infer<typeof cvEducationSchema>;
const cvCertificationSchema = z.strictObject({
  credentialId: shortText,
  endDate: month.nullish(),
  id: identifier,
  issuer: z.string().min(1).max(500),
  name: z.string().min(1).max(500),
  showInCv: z.boolean(),
  startDate: month.nullish(),
  url: url.nullish(),
});
export type CvCertification = z.infer<typeof cvCertificationSchema>;
const cvPaperSchema = z.strictObject({
  authors: shortText,
  description,
  id: identifier,
  venue: shortText,
  title: z.string().min(1).max(500),
  showInCv: z.boolean(),
  startDate: month.nullish(),
  url: url.nullish(),
});
export type CvPaper = z.infer<typeof cvPaperSchema>;
const cvAwardSchema = z.strictObject({
  description,
  id: identifier,
  issuer: shortText,
  title: z.string().min(1).max(500),
  showInCv: z.boolean(),
  startDate: month.nullish(),
  url: url.nullish(),
});
export type CvAward = z.infer<typeof cvAwardSchema>;
const cvProjectSchema = z.strictObject({
  section: z.literal("openSource").optional(),
  description,
  endDate: month.nullish(),
  id: identifier,
  images,
  kind: shortText,
  showInCv: z.boolean(),
  startDate: month.nullish(),
  tags: z.array(z.string().min(1).max(80)).max(30).optional(),
  title: z.string().min(1).max(500),
  url: url.nullish(),
});
export type CvProject = z.infer<typeof cvProjectSchema>;

export const cvSectionIds = [
  "positions",
  "educations",
  "projects",
  "certifications",
  "papers",
  "awards",
  "openSource",
] as const;
export type CvSectionId = (typeof cvSectionIds)[number];

const cvSectionLayoutSchema = z
  .array(z.strictObject({ id: z.enum(cvSectionIds), enabled: z.boolean() }))
  .max(cvSectionIds.length)
  .refine((sections) => new Set(sections.map(({ id }) => id)).size === sections.length);

export type CvSectionLayout = z.infer<typeof cvSectionLayoutSchema>;

export function resolveCvSectionLayout(layout: CvSectionLayout = []): CvSectionLayout {
  const configured = new Set(layout.map(({ id }) => id));
  return [
    ...layout,
    ...cvSectionIds
      .filter((id) => !configured.has(id))
      .map((id) => ({ id, enabled: id !== "openSource" })),
  ];
}

export const cvDocumentSchema = z
  .strictObject({
    appearance: cvAppearanceSchema.optional(),
    awardOrder: z.array(identifier).max(200).optional(),
    awards: z.array(cvAwardSchema).max(200).optional(),
    paperOrder: z.array(identifier).max(200).optional(),
    papers: z.array(cvPaperSchema).max(200).optional(),
    certificationOrder: z.array(identifier).max(200).optional(),
    certifications: z.array(cvCertificationSchema).max(200).optional(),
    educationOrder: z.array(identifier).max(200).optional(),
    educations: z.array(cvEducationSchema).max(200).optional(),
    profile: cvProfileSchema.nullable(),
    positions: z.array(cvPositionSchema).max(200),
    projects: z.array(cvProjectSchema).max(200),
    positionOrder: z.array(identifier).max(200),
    projectOrder: z.array(identifier).max(200),
    sectionLayout: cvSectionLayoutSchema.optional(),
  })
  .superRefine((document, context) => {
    for (const [items, order] of [
      [document.positions, document.positionOrder],
      [document.projects, document.projectOrder],
      [document.educations ?? [], document.educationOrder ?? []],
      [document.certifications ?? [], document.certificationOrder ?? []],
      [document.papers ?? [], document.paperOrder ?? []],
      [document.awards ?? [], document.awardOrder ?? []],
    ] as const) {
      const ids = new Set(items.map((item) => item.id));
      if (
        ids.size !== items.length ||
        new Set(order).size !== order.length ||
        order.some((id) => !ids.has(id))
      ) {
        context.addIssue({
          code: "custom",
          message: "Item identifiers and order must be unique and consistent",
        });
      }
      for (const item of items) {
        if (item.startDate && "endDate" in item && item.endDate && item.endDate < item.startDate) {
          context.addIssue({ code: "custom", message: "End month must not precede start month" });
        }
      }
    }
  });
export type CvDocument = z.infer<typeof cvDocumentSchema>;

export function parseCvDocument(value: unknown): CvDocument {
  const result = cvDocumentSchema.safeParse(value);
  if (!result.success) throw new Error("Malformed document payload");
  return result.data;
}

function assertCvDocumentSize(payload: string) {
  if (new TextEncoder().encode(payload).byteLength > cvDocumentMaxBytes)
    throw new Error("Unsupported CV document");
}

export function parseCvDocumentPayload(payload: string, version: number): CvDocument {
  if (version !== 1) throw new Error("Unsupported CV document");
  assertCvDocumentSize(payload);
  const document = parseCvDocument(JSON.parse(payload));
  assertCvDocumentSize(JSON.stringify(document));
  return document;
}

export function createEmptyCvDocument(): CvDocument {
  return {
    profile: null,
    positions: [],
    projects: [],
    positionOrder: [],
    projectOrder: [],
    educations: [],
    educationOrder: [],
    papers: [],
    paperOrder: [],
    certifications: [],
    certificationOrder: [],
  };
}

function visible<T extends { id: string; showInCv: boolean }>(items: T[], order: string[]) {
  const selected = items.filter((item) => item.showInCv);
  const ids = new Set(selected.map((item) => item.id));
  return { items: selected, order: order.filter((id) => ids.has(id)) };
}

export function createPublicCvDocument(document: CvDocument): CvDocument {
  const parsed = parseCvDocument(document);
  const enabled = new Set(
    resolveCvSectionLayout(parsed.sectionLayout)
      .filter((section) => section.enabled)
      .map(({ id }) => id),
  );
  const positions = visible(enabled.has("positions") ? parsed.positions : [], parsed.positionOrder);
  const projects = visible(
    parsed.projects.filter((project) => enabled.has(project.section ?? "projects")),
    parsed.projectOrder,
  );
  const educations = visible(
    enabled.has("educations") ? (parsed.educations ?? []) : [],
    parsed.educationOrder ?? [],
  );
  const papers = visible(
    enabled.has("papers") ? (parsed.papers ?? []) : [],
    parsed.paperOrder ?? [],
  );
  const awards = visible(
    enabled.has("awards") ? (parsed.awards ?? []) : [],
    parsed.awardOrder ?? [],
  );
  const certifications = visible(
    enabled.has("certifications") ? (parsed.certifications ?? []) : [],
    parsed.certificationOrder ?? [],
  );
  const snapshot = {
    ...parsed,
    ...(parsed.awards === undefined ? {} : { awards: awards.items }),
    ...(parsed.awardOrder === undefined ? {} : { awardOrder: awards.order }),
    ...(parsed.papers === undefined ? {} : { papers: papers.items }),
    ...(parsed.paperOrder === undefined ? {} : { paperOrder: papers.order }),
    positions: positions.items,
    positionOrder: positions.order,
    projects: projects.items,
    projectOrder: projects.order,
    ...(parsed.educations === undefined ? {} : { educations: educations.items }),
    ...(parsed.educationOrder === undefined ? {} : { educationOrder: educations.order }),
    ...(parsed.certifications === undefined ? {} : { certifications: certifications.items }),
    ...(parsed.certificationOrder === undefined
      ? {}
      : { certificationOrder: certifications.order }),
  };
  assertCvDocumentSize(JSON.stringify(snapshot));
  return snapshot;
}

export function cvDocumentImageIds(document: CvDocument): Set<string> {
  return new Set(
    [...document.positions, ...document.projects].flatMap(
      (item) => item.images?.map((image) => image.id) ?? [],
    ),
  );
}

export const cvPdfOptionsSchema = z.strictObject({
  appearance: z.strictObject({
    background: z.enum(["white", "sand", "mist", "blush", "lavender"]),
  }),
  paperIds: z.array(identifier).max(200).optional(),
  awardIds: z.array(identifier).max(200).optional(),
  certificationIds: z.array(identifier).max(200),
  educationIds: z.array(identifier).max(200),
  includeAvatar: z.boolean(),
  positionIds: z.array(identifier).max(200),
  projectIds: z.array(identifier).max(200),
});
