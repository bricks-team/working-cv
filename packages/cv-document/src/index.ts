import { z } from "zod";

/** Includes current/public documents, 50 revisions, 20 saved versions, 60 images and an avatar. */
export const accountBackupMaxBytes = 160 * 1024 * 1024;
/** Raw input, canonical stored JSON and public snapshots share this UTF-8 byte limit. */
export const cvDocumentMaxBytes = 1_000_000;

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
const url = z
  .string()
  .max(2048)
  .refine((value) => {
    try {
      return ["https:", "http:", "mailto:", "tel:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use an HTTP, HTTPS, email, or telephone URL");

export const cvAppearanceSchema = z.strictObject({
  backgroundColor: z.string().regex(/^#[0-9a-f]{6}$/i),
});
export type CvAppearance = z.infer<typeof cvAppearanceSchema>;
export const cvLinkSchema = z.strictObject({ label: z.string().min(1).max(160), url });
export type CvLink = z.infer<typeof cvLinkSchema>;
export const cvGalleryImageSchema = z.strictObject({
  height: z.number().int().min(1).max(1600),
  id: z.uuidv4(),
  width: z.number().int().min(1).max(1600),
});
export type CvGalleryImage = z.infer<typeof cvGalleryImageSchema>;
const images = z.array(cvGalleryImageSchema).max(3).optional();

export const cvProfileSchema = z.strictObject({
  address: shortText,
  bio: description,
  displayName: z.string().max(160).nullish(),
  headline: z.string().max(160).nullish(),
  links: z.array(cvLinkSchema).max(30).optional(),
  location: z.string().max(160).nullish(),
  phone: z.string().max(80).nullish(),
  showExperienceTimeline: z.boolean().optional(),
  website: url.nullish(),
});
export type CvProfile = z.infer<typeof cvProfileSchema>;

export const cvPositionSchema = z.strictObject({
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
export const cvEducationSchema = z.strictObject({
  degree: shortText,
  description,
  endDate: month.nullish(),
  fieldOfStudy: shortText,
  id: identifier,
  institution: z.string().min(1).max(500),
  institutionId: identifier.optional(),
  location: shortText,
  showInCv: z.boolean(),
  startDate: month.nullish(),
});
export type CvEducation = z.infer<typeof cvEducationSchema>;
export const cvCertificationSchema = z.strictObject({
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
export const cvProjectSchema = z.strictObject({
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

export const cvDocumentSchema = z
  .strictObject({
    appearance: cvAppearanceSchema.optional(),
    certificationOrder: z.array(identifier).max(200).optional(),
    certifications: z.array(cvCertificationSchema).max(200).optional(),
    educationOrder: z.array(identifier).max(200).optional(),
    educations: z.array(cvEducationSchema).max(200).optional(),
    profile: cvProfileSchema.nullable(),
    positions: z.array(cvPositionSchema).max(200),
    projects: z.array(cvProjectSchema).max(200),
    positionOrder: z.array(identifier).max(200),
    projectOrder: z.array(identifier).max(200),
  })
  .superRefine((document, context) => {
    for (const [items, order] of [
      [document.positions, document.positionOrder],
      [document.projects, document.projectOrder],
      [document.educations ?? [], document.educationOrder ?? []],
      [document.certifications ?? [], document.certificationOrder ?? []],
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
        if (item.startDate && item.endDate && item.endDate < item.startDate) {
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
  const positions = visible(parsed.positions, parsed.positionOrder);
  const projects = visible(parsed.projects, parsed.projectOrder);
  const educations = visible(parsed.educations ?? [], parsed.educationOrder ?? []);
  const certifications = visible(parsed.certifications ?? [], parsed.certificationOrder ?? []);
  const snapshot = {
    ...parsed,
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
    decoration: z.enum(["none", "dots", "frame"]),
  }),
  certificationIds: z.array(identifier).max(200),
  educationIds: z.array(identifier).max(200),
  includeAvatar: z.boolean(),
  positionIds: z.array(identifier).max(200),
  projectIds: z.array(identifier).max(200),
});
