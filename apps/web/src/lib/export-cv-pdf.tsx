import {
  Document,
  Font,
  Image,
  Link,
  Page,
  pdf,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import { formatCvDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import pretendardRegularUrl from "pretendard/dist/web/static/woff/Pretendard-Regular.woff?url";
import pretendardSemiBoldUrl from "pretendard/dist/web/static/woff/Pretendard-SemiBold.woff?url";

Font.register({
  family: "Pretendard",
  fonts: [
    { fontWeight: 400, src: pretendardRegularUrl },
    { fontWeight: 600, src: pretendardSemiBoldUrl },
  ],
});
Font.registerHyphenationCallback((word) => [word]);

const colors = {
  border: "#D8DADC",
  muted: "#6B7075",
  primary: "#17191C",
  subtle: "#8B9095",
  tagBackground: "#F2F3F4",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    color: colors.primary,
    fontFamily: "Pretendard",
    fontSize: 9,
    lineHeight: 1.55,
    paddingBottom: "14mm",
    paddingLeft: "16mm",
    paddingRight: "16mm",
    paddingTop: "14mm",
  },
  identity: { alignItems: "center", flexDirection: "row", gap: 11 },
  identityAvatar: { borderRadius: 21, height: 42, objectFit: "cover", width: 42 },
  identityText: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  name: { fontSize: 20, fontWeight: 600, lineHeight: 1.2 },
  headline: { color: colors.muted, fontSize: 10.5, marginTop: 3 },
  bio: { marginTop: 13 },
  metadata: { color: colors.subtle, flexDirection: "row", gap: 5, marginTop: 12 },
  supportingDetails: { gap: 6, marginTop: 9 },
  supportingContent: { flexDirection: "row", flexGrow: 1, flexShrink: 1, flexWrap: "wrap", gap: 5 },
  link: { color: colors.primary, textDecoration: "underline" },
  tag: {
    backgroundColor: colors.tagBackground,
    borderRadius: 3,
    color: colors.muted,
    fontSize: 7.5,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  sections: { gap: 25, marginTop: 28 },
  section: { gap: 14 },
  sectionHeader: {
    borderBottomColor: colors.border,
    borderBottomWidth: 0.7,
    fontSize: 9,
    fontWeight: 600,
    paddingBottom: 6,
  },
  entries: { gap: 18 },
  entry: { flexDirection: "row", gap: 20 },
  entryMetadata: {
    color: colors.muted,
    flexBasis: 122,
    flexGrow: 0,
    flexShrink: 0,
    fontSize: 7.5,
    maxWidth: 122,
    minWidth: 122,
    width: 122,
  },
  entryDuration: { color: colors.subtle, marginTop: 1 },
  entryLocation: { color: colors.subtle, marginTop: 2 },
  entryContent: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  entryTitle: { fontSize: 10, fontWeight: 600, lineHeight: 1.35 },
  entrySubtitle: { color: colors.muted, marginTop: 2 },
  body: { color: colors.muted, marginTop: 6 },
  highlights: { color: colors.muted, gap: 2.5, marginTop: 7, paddingLeft: 7 },
  highlight: { flexDirection: "row", gap: 5 },
  bullet: { width: 4 },
  credential: { color: colors.subtle, fontSize: 7.5, marginTop: 5 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 7 },
});

export interface CvPdfData {
  readonly avatarUrl?: string;
  readonly certifications: CertificationData[];
  readonly educations: EducationData[];
  readonly positions: PositionData[];
  readonly profile: ProfileData | null;
  readonly projects: ProjectData[];
  readonly username: string;
}

type CvPdfDocumentData = Omit<CvPdfData, "avatarUrl"> & { readonly avatar?: string };

function markdownToText(value: string) {
  return value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s{0,3}(?:#{1,6}|>)\s+/gm, "")
    .replace(/(?:\*\*|__|~~|`)(.*?)(?:\*\*|__|~~|`)/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .trim();
}

function PdfTags({ values }: { readonly values: string[] }) {
  return (
    <View style={styles.tags}>
      {values.map((value) => (
        <Text key={value} style={styles.tag}>
          {value}
        </Text>
      ))}
    </View>
  );
}

function PdfEntry({
  children,
  durationMetadata,
  metadata,
  secondaryMetadata,
}: {
  readonly children: React.ReactNode;
  readonly durationMetadata?: string | null;
  readonly metadata?: string | null;
  readonly secondaryMetadata?: string | null;
}) {
  return (
    <View style={styles.entry} wrap={false}>
      <View style={styles.entryMetadata}>
        {metadata ? <Text>{metadata}</Text> : null}
        {durationMetadata ? <Text style={styles.entryDuration}>({durationMetadata})</Text> : null}
        {secondaryMetadata ? <Text style={styles.entryLocation}>{secondaryMetadata}</Text> : null}
      </View>
      <View style={styles.entryContent}>{children}</View>
    </View>
  );
}

function PdfSection({
  children,
  title,
}: {
  readonly children: React.ReactNode;
  readonly title: string;
}) {
  return (
    <View style={styles.section}>
      <Text minPresenceAhead={50} style={styles.sectionHeader}>
        {title}
      </Text>
      <View style={styles.entries}>{children}</View>
    </View>
  );
}

function CvPdfDocument({
  avatar,
  certifications,
  educations,
  positions,
  profile,
  projects,
  username,
}: CvPdfDocumentData) {
  const presentLabel = m.cv_present();
  const displayName = profile?.displayName?.trim() || username;
  const links = profile?.website
    ? [{ label: m.profile_form_website(), url: profile.website }, ...(profile.links ?? [])]
    : (profile?.links ?? []);
  const dateMetadata = (value: { startDate?: string | null; endDate?: string | null }) => {
    const parts = formatCvDateRangeParts(value, presentLabel, {
      durationLabel: formatCvDuration,
    });
    return {
      durationMetadata: parts?.duration,
      metadata: parts?.dateRange,
    };
  };

  return (
    <Document author={displayName} subject="Curriculum vitae" title={`${displayName} - CV`}>
      <Page size="A4" style={styles.page}>
        <View>
          <View style={styles.identity}>
            {avatar ? <Image src={avatar} style={styles.identityAvatar} /> : null}
            <View style={styles.identityText}>
              <Text style={styles.name}>{displayName}</Text>
              {profile?.headline ? <Text style={styles.headline}>{profile.headline}</Text> : null}
            </View>
          </View>
          {profile?.bio ? <Text style={styles.bio}>{markdownToText(profile.bio)}</Text> : null}
          {profile?.location ? (
            <View style={styles.metadata}>
              <Text>{profile.location}</Text>
            </View>
          ) : null}
          {links.length > 0 ? (
            <View style={styles.supportingDetails}>
              <View style={styles.supportingContent}>
                {links.map((link) => (
                  <Link
                    key={`${link.label}:${link.url}`}
                    src={sanitizeUrl(link.url)}
                    style={styles.link}
                  >
                    {link.label}
                  </Link>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.sections}>
          {positions.length > 0 ? (
            <PdfSection title={m.cv_experience()}>
              {positions.map((position) => (
                <PdfEntry
                  key={position.id}
                  {...dateMetadata(position)}
                  secondaryMetadata={position.location}
                >
                  <Text style={styles.entryTitle}>{position.company}</Text>
                  <Text style={styles.entrySubtitle}>{position.role}</Text>
                  {position.summary ? (
                    <Text style={styles.body}>{markdownToText(position.summary)}</Text>
                  ) : null}
                  {position.highlights?.length ? (
                    <View style={styles.highlights}>
                      {withUniqueKey(position.highlights).map(({ key, value: highlight }) => (
                        <View key={key} style={styles.highlight}>
                          <Text style={styles.bullet}>•</Text>
                          <Text>{highlight}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {educations.length > 0 ? (
            <PdfSection title={m.cv_education()}>
              {educations.map((education) => (
                <PdfEntry
                  key={education.id}
                  {...dateMetadata(education)}
                  secondaryMetadata={education.location}
                >
                  <Text style={styles.entryTitle}>{education.institution}</Text>
                  {education.degree || education.fieldOfStudy ? (
                    <Text style={styles.entrySubtitle}>
                      {[education.degree, education.fieldOfStudy].filter(Boolean).join(" · ")}
                    </Text>
                  ) : null}
                  {education.description ? (
                    <Text style={styles.body}>{markdownToText(education.description)}</Text>
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {projects.length > 0 ? (
            <PdfSection title={m.cv_projects()}>
              {projects.map((project) => (
                <PdfEntry
                  key={project.id}
                  {...dateMetadata(project)}
                  secondaryMetadata={project.kind}
                >
                  {project.url ? (
                    <Link src={sanitizeUrl(project.url)} style={[styles.entryTitle, styles.link]}>
                      {project.title}
                    </Link>
                  ) : (
                    <Text style={styles.entryTitle}>{project.title}</Text>
                  )}
                  {project.description ? (
                    <Text style={styles.body}>{markdownToText(project.description)}</Text>
                  ) : null}
                  {project.tags?.length ? <PdfTags values={project.tags} /> : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {certifications.length > 0 ? (
            <PdfSection title={m.cv_certifications()}>
              {certifications.map((certification) => (
                <PdfEntry
                  key={certification.id}
                  metadata={formatCvDateRange(certification, m.cv_no_expiration())}
                >
                  {certification.url ? (
                    <Link
                      src={sanitizeUrl(certification.url)}
                      style={[styles.entryTitle, styles.link]}
                    >
                      {certification.name}
                    </Link>
                  ) : (
                    <Text style={styles.entryTitle}>{certification.name}</Text>
                  )}
                  <Text style={styles.entrySubtitle}>{certification.issuer}</Text>
                  {certification.credentialId ? (
                    <Text style={styles.credential}>
                      {m.cv_credential_id({ id: certification.credentialId })}
                    </Text>
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}
        </View>
      </Page>
    </Document>
  );
}

function safeFilename(value: string) {
  return (
    value
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim() || "CV"
  );
}

function formatTimestamp(value: Date) {
  return [
    value.getFullYear(),
    value.getMonth() + 1,
    value.getDate(),
    value.getHours(),
    value.getMinutes(),
    value.getSeconds(),
  ]
    .map((part, index) =>
      index === 0 ? String(part).padStart(4, "0") : String(part).padStart(2, "0"),
    )
    .join("");
}

async function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Avatar conversion failed"))),
      "image/png",
    );
  });
}

async function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Avatar read failed")));
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Avatar read failed"));
    });
    reader.readAsDataURL(blob);
  });
}

async function loadPdfAvatar(avatarUrl: string) {
  const response = await fetch(avatarUrl, { credentials: "omit" });
  if (!response.ok) throw new Error(`Avatar request failed with status ${response.status}`);
  const blob = await response.blob();
  if (blob.type === "image/png" || blob.type === "image/jpeg") return blobToDataUrl(blob);

  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = globalThis.document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Avatar conversion context is unavailable");
    context.drawImage(bitmap, 0, 0);
    return await blobToDataUrl(await canvasToPng(canvas));
  } finally {
    bitmap.close();
  }
}

async function resolvePdfAvatar(avatarUrl: string | undefined) {
  if (!avatarUrl) return undefined;
  try {
    return await loadPdfAvatar(avatarUrl);
  } catch {
    // Provider avatars often refuse CORS fetch(); keep exporting without an image.
    return undefined;
  }
}

export type CvPdfExportResult = "cancelled" | "downloaded" | "shared";

function isAppleTouchDevice() {
  const { maxTouchPoints, platform, userAgent } = globalThis.navigator;
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

function downloadPdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = globalThis.document.createElement("a");
  link.download = filename;
  link.href = url;
  link.style.display = "none";
  globalThis.document.body.appendChild(link);
  link.click();
  link.remove();
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function sharePdf(blob: Blob, filename: string): Promise<CvPdfExportResult | undefined> {
  if (!isAppleTouchDevice() || !globalThis.navigator.share || !globalThis.navigator.canShare) {
    return undefined;
  }

  try {
    const file = new File([blob], filename, { type: "application/pdf" });
    if (!globalThis.navigator.canShare({ files: [file] })) return undefined;
    await globalThis.navigator.share({ files: [file], title: filename });
    return "shared";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    return undefined;
  }
}

export async function exportCvPdf(data: CvPdfData, now = new Date()) {
  const { avatarUrl, ...documentData } = data;
  const avatar = await resolvePdfAvatar(avatarUrl);
  const blob = await pdf(<CvPdfDocument {...documentData} avatar={avatar} />).toBlob();
  const filename = `${safeFilename(data.username)}-working.cv-${formatTimestamp(now)}.pdf`;
  const shareResult = await sharePdf(blob, filename);
  if (shareResult) return shareResult;

  downloadPdf(blob, filename);
  return "downloaded";
}
