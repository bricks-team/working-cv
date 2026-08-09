import { Document, Font, Link, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import { formatCvDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { getSkillLabel } from "~/i18n/constants";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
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
  identity: { flexDirection: "row", alignItems: "flex-end" },
  identityText: { flexGrow: 1, flexShrink: 1 },
  name: { fontSize: 20, fontWeight: 600, lineHeight: 1.2 },
  headline: { color: colors.muted, fontSize: 10.5, marginTop: 3 },
  bio: { marginTop: 13 },
  metadata: { color: colors.subtle, flexDirection: "row", gap: 5, marginTop: 12 },
  supportingDetails: { gap: 6, marginTop: 9 },
  supportingRow: { flexDirection: "row", gap: 10 },
  supportingLabel: { color: colors.subtle, fontSize: 8, fontWeight: 600, width: 42 },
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
  entryMetadata: { color: colors.muted, flexShrink: 0, fontSize: 7.5, width: 122 },
  entryDuration: { color: colors.subtle, marginTop: 1 },
  entryLocation: { color: colors.subtle, marginTop: 2 },
  entryContent: { flexGrow: 1, flexShrink: 1 },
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
  readonly certifications: CertificationData[];
  readonly educations: EducationData[];
  readonly positions: PositionData[];
  readonly profile: ProfileData | null;
  readonly projects: ProjectData[];
  readonly username: string;
}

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
  certifications,
  educations,
  positions,
  profile,
  projects,
  username,
}: CvPdfData) {
  const locale = getLocale();
  const presentLabel = m.cv_present();
  const displayName = profile?.displayName?.trim() || username;
  const links = profile?.links ?? [];
  const skills = (profile?.skills ?? []).map((skill) => getSkillLabel(skill, locale));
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
            <View style={styles.identityText}>
              <Text style={styles.name}>{displayName}</Text>
              {profile?.headline ? <Text style={styles.headline}>{profile.headline}</Text> : null}
            </View>
          </View>
          {profile?.bio ? <Text style={styles.bio}>{markdownToText(profile.bio)}</Text> : null}
          {profile?.location || profile?.website ? (
            <View style={styles.metadata}>
              {profile.location ? <Text>{profile.location}</Text> : null}
              {profile.location && profile.website ? <Text>·</Text> : null}
              {profile.website ? (
                <Link src={sanitizeUrl(profile.website)} style={styles.link}>
                  {profile.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </Link>
              ) : null}
            </View>
          ) : null}
          {links.length > 0 || skills.length > 0 ? (
            <View style={styles.supportingDetails}>
              {links.length > 0 ? (
                <View style={styles.supportingRow}>
                  <Text style={styles.supportingLabel}>{m.cv_links()}</Text>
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
              {skills.length > 0 ? (
                <View style={styles.supportingRow}>
                  <Text style={styles.supportingLabel}>{m.cv_skills()}</Text>
                  <View style={styles.supportingContent}>
                    {skills.map((skill) => (
                      <Text key={skill} style={styles.tag}>
                        {skill}
                      </Text>
                    ))}
                  </View>
                </View>
              ) : null}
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

export async function exportCvPdf(data: CvPdfData, filename: string) {
  const blob = await pdf(<CvPdfDocument {...data} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = globalThis.document.createElement("a");
  link.download = `${safeFilename(filename)}.pdf`;
  link.href = url;
  link.click();
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 0);
}
