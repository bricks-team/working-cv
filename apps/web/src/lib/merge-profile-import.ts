import { cvDocumentSchema, type CvDocument } from "@working-cv/cv-document";
import { orderItems } from "./order-items";
import type { ProfileImportData } from "./profile-import";

function itemKey(values: readonly (string | null | undefined)[]) {
  return values
    .map((value) => value?.normalize("NFKC").trim().toLocaleLowerCase("en") ?? "")
    .join("\u0000");
}

function importUrlKey(url: string) {
  try {
    return new URL(url).href;
  } catch {
    return url.trim();
  }
}

function appendUnique<Item>({
  createId,
  existing = [],
  imported,
  key,
  order = [],
}: {
  createId: () => string;
  existing?: (Item & { id: string })[];
  imported: readonly Item[];
  key: (item: Item) => string;
  order?: string[];
}) {
  if (!imported.length) return null;
  const seen = new Set(existing.map(key));
  const additions = imported.flatMap((item) => {
    const nextKey = key(item);
    if (seen.has(nextKey)) return [];
    seen.add(nextKey);
    const id = createId();
    return [{ ...item, id }];
  });
  if (!additions.length) return null;
  return {
    items: [...existing, ...additions],
    order: [...orderItems(existing, order), ...additions].map(({ id }) => id),
  };
}

export function mergeProfileImportIntoDocument(
  document: CvDocument,
  imported: ProfileImportData,
  createId: () => string = () => crypto.randomUUID(),
): CvDocument | null {
  const positions = appendUnique({
    createId,
    existing: document.positions,
    imported: imported.positions,
    key: (item) => itemKey([item.company, item.role, item.startDate, item.endDate]),
    order: document.positionOrder,
  });
  const educations = appendUnique({
    createId,
    existing: document.educations,
    imported: imported.educations,
    key: (item) =>
      itemKey([item.institution, item.degree, item.fieldOfStudy, item.startDate, item.endDate]),
    order: document.educationOrder,
  });
  const certifications = appendUnique({
    createId,
    existing: document.certifications,
    imported: imported.certifications,
    key: (item) => itemKey([item.name, item.issuer, item.credentialId]),
    order: document.certificationOrder,
  });
  const projects = appendUnique({
    createId,
    existing: document.projects,
    imported: imported.projects,
    key: (item) =>
      JSON.stringify([itemKey([item.title, item.startDate]), importUrlKey(item.url ?? "")]),
    order: document.projectOrder,
  });
  const merged = {
    ...document,
    ...(certifications && {
      certificationOrder: certifications.order,
      certifications: certifications.items,
    }),
    ...(educations && { educationOrder: educations.order, educations: educations.items }),
    ...(positions && { positionOrder: positions.order, positions: positions.items }),
    ...(projects && { projectOrder: projects.order, projects: projects.items }),
  };
  const importedProfile = imported.profile;
  if (importedProfile) {
    const currentProfile = document.profile ?? {};
    const links = [...(currentProfile.links ?? [])];
    const urls = new Set(links.map(({ url }) => importUrlKey(url)));
    for (const link of importedProfile.links ?? []) {
      const key = importUrlKey(link.url);
      if (urls.has(key)) continue;
      urls.add(key);
      links.push(link);
    }
    merged.profile = {
      ...currentProfile,
      address:
        currentProfile.contactLocation === undefined
          ? currentProfile.address || importedProfile.address || null
          : currentProfile.address,
      bio: currentProfile.bio || importedProfile.bio || null,
      displayName: currentProfile.displayName || importedProfile.displayName || null,
      headline: currentProfile.headline || importedProfile.headline || null,
      links,
      location:
        currentProfile.contactLocation === undefined
          ? currentProfile.location || importedProfile.location || null
          : currentProfile.location,
      phone: currentProfile.phone || importedProfile.phone || null,
      website: currentProfile.website || importedProfile.website || null,
    };
  }
  return cvDocumentSchema.safeParse(merged).success ? merged : null;
}
