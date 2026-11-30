import { cvDocumentSchema, type CvDocument } from "@working-cv/cv-document";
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
): CvDocument | null {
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
    key: (item) =>
      JSON.stringify([itemKey([item.title, item.startDate]), importUrlKey(item.url ?? "")]),
  });
  const currentProfile = document.profile ?? {};
  const importedProfile = imported.profile ?? {};
  const profileLinks = [...(currentProfile.links ?? [])];
  const profileLinkUrls = new Set(profileLinks.map(({ url }) => importUrlKey(url)));
  for (const link of importedProfile.links ?? []) {
    const key = importUrlKey(link.url);
    if (profileLinkUrls.has(key)) continue;
    profileLinkUrls.add(key);
    profileLinks.push(link);
  }

  const merged = {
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
          address:
            currentProfile.contactLocation === undefined
              ? currentProfile.address || importedProfile.address || null
              : currentProfile.address,
          bio: currentProfile.bio || importedProfile.bio || null,
          displayName: currentProfile.displayName || importedProfile.displayName || null,
          headline: currentProfile.headline || importedProfile.headline || null,
          links: profileLinks,
          location:
            currentProfile.contactLocation === undefined
              ? currentProfile.location || importedProfile.location || null
              : currentProfile.location,
          phone: currentProfile.phone || importedProfile.phone || null,
          website: currentProfile.website || importedProfile.website || null,
        }
      : document.profile,
    projectOrder: [...document.projectOrder, ...projects.map(({ id }) => id)],
    projects: [...document.projects, ...projects],
  };
  return cvDocumentSchema.safeParse(merged).success ? merged : null;
}
