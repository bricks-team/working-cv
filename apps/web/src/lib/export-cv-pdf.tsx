import type {
  CvCertification,
  CvPaper,
  CvEducation,
  CvPosition,
  CvProfile,
  CvProject,
} from "@working-cv/cv-document";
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
import notoSansJpRegularUrl from "@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-400-normal.woff?url";
import notoSansJpSemiBoldUrl from "@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-700-normal.woff?url";
import notoSansScRegularUrl from "@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff?url";
import notoSansScSemiBoldUrl from "@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-700-normal.woff?url";
import notoSansTcRegularUrl from "@fontsource/noto-sans-tc/files/noto-sans-tc-chinese-traditional-400-normal.woff?url";
import notoSansTcSemiBoldUrl from "@fontsource/noto-sans-tc/files/noto-sans-tc-chinese-traditional-700-normal.woff?url";
import type { Definition, PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { createCvAppearancePalette } from "~/lib/cv-appearance";
import { formatCertificationDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { cvMarkdownTypography } from "~/lib/cv-markdown-typography";
import { downloadBlob } from "~/lib/download-blob";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import {
  cvPdfBackgrounds,
  defaultCvPdfAppearance,
  type CvPdfAppearance,
} from "~/lib/pdf-appearance";
import { supportsPretendardPdfSubset } from "~/lib/pdf-font-coverage";
import { sanitizeUrl } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import { getLocale, type Locale } from "~/paraglide/runtime";
import pretendardFullRegularUrl from "pretendard/dist/web/static/woff/Pretendard-Regular.woff?url";
import pretendardFullSemiBoldUrl from "pretendard/dist/web/static/woff/Pretendard-SemiBold.woff?url";
import pretendardSubsetRegularUrl from "pretendard/dist/web/static/woff-subset/Pretendard-Regular.subset.woff?url";
import pretendardSubsetSemiBoldUrl from "pretendard/dist/web/static/woff-subset/Pretendard-SemiBold.subset.woff?url";

const pdfFontFamilies = {
  full: "Pretendard PDF Full",
  ja: "Noto Sans JP PDF",
  subset: "Pretendard PDF Subset",
  "zh-Hans": "Noto Sans SC PDF",
  "zh-Hant": "Noto Sans TC PDF",
} as const;

const localizedPdfFontFamilies: Partial<Record<Locale, string>> = {
  ja: pdfFontFamilies.ja,
  "zh-Hans": pdfFontFamilies["zh-Hans"],
  "zh-Hant": pdfFontFamilies["zh-Hant"],
};

function registerPdfFont(family: string, regular: string, semiBold: string) {
  Font.register({
    family,
    fonts: [
      { fontWeight: 400, src: regular },
      { fontStyle: "italic", fontWeight: 400, src: regular },
      { fontWeight: 600, src: semiBold },
    ],
  });
}

registerPdfFont(pdfFontFamilies.subset, pretendardSubsetRegularUrl, pretendardSubsetSemiBoldUrl);
registerPdfFont(pdfFontFamilies.full, pretendardFullRegularUrl, pretendardFullSemiBoldUrl);
registerPdfFont(pdfFontFamilies.ja, notoSansJpRegularUrl, notoSansJpSemiBoldUrl);
registerPdfFont(pdfFontFamilies["zh-Hans"], notoSansScRegularUrl, notoSansScSemiBoldUrl);
registerPdfFont(pdfFontFamilies["zh-Hant"], notoSansTcRegularUrl, notoSansTcSemiBoldUrl);
Font.registerHyphenationCallback((word) => [word]);

const { primaryTextColor, secondaryTextColor, tertiaryTextColor } = createCvAppearancePalette(
  cvPdfBackgrounds[defaultCvPdfAppearance.background].backgroundColor,
);
const { body: markdownBody, heading: markdownHeading } = cvMarkdownTypography;
const pointsPerPixel = 72 / 96;
const pdfMarkdownFontReductionPx = 1;
const pdfBodyFontSize = (markdownBody.fontSize - pdfMarkdownFontReductionPx) * pointsPerPixel;
const bodyLineHeightRatio = markdownBody.lineHeight / markdownBody.fontSize;
const markdownHeadingStyles = markdownHeading.levels.map(({ before, fontSize, fontWeight }) => ({
  before: before * pointsPerPixel,
  fontSize: (fontSize - pdfMarkdownFontReductionPx) * pointsPerPixel,
  fontWeight,
  lineHeight: markdownHeading.lineHeight,
}));

const styles = StyleSheet.create({
  page: {
    color: primaryTextColor,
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
  headline: { color: secondaryTextColor, fontSize: 10.5, marginTop: 3 },
  bio: { marginTop: 13 },
  metadata: {
    color: tertiaryTextColor,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 12,
  },
  supportingDetails: { gap: 6, marginTop: 9 },
  supportingContent: { flexDirection: "row", flexGrow: 1, flexShrink: 1, flexWrap: "wrap", gap: 5 },
  link: { color: primaryTextColor, textDecoration: "underline" },
  tag: {
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  tagLabel: {
    color: secondaryTextColor,
    fontSize: 7.5,
    lineHeight: 1.2,
  },
  sections: { gap: 25, marginTop: 28 },
  section: { gap: 14 },
  sectionHeader: {
    borderBottomWidth: 0.7,
    fontSize: 10.5,
    fontWeight: 600,
    paddingBottom: 6,
  },
  entries: { gap: 18 },
  entry: { flexDirection: "row", gap: 16 },
  entryMetadata: {
    color: secondaryTextColor,
    flexBasis: 96,
    flexGrow: 0,
    flexShrink: 0,
    fontSize: 7.75,
    lineHeight: 1.45,
    maxWidth: 96,
    minWidth: 96,
    width: 96,
  },
  entryDuration: { color: tertiaryTextColor, marginTop: 1 },
  entryLocation: { color: tertiaryTextColor, marginTop: 2 },
  entryContent: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  entryTitle: { fontSize: 11.25, fontWeight: 600, lineHeight: 1.35 },
  entrySubtitle: { color: secondaryTextColor, marginTop: 2 },
  body: { marginTop: 6 },
  markdownBlock: {
    fontSize: pdfBodyFontSize,
    lineHeight: bodyLineHeightRatio,
  },
  markdownListItem: { flexDirection: "row", gap: 5 },
  markdownListItemSpacing: { marginTop: 2.5 },
  markdownListMarker: { width: 8 },
  markdownListContent: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  markdownStrong: { fontWeight: 600 },
  markdownEmphasis: { fontStyle: "italic" },
  credential: { color: tertiaryTextColor, fontSize: 7.5, marginTop: 5 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 7 },
});

export interface CvPdfData {
  readonly appearance?: CvPdfAppearance;
  readonly avatarUrl?: string;
  readonly certifications: CvCertification[];
  readonly papers?: CvPaper[];
  readonly educations: CvEducation[];
  readonly positions: CvPosition[];
  readonly profile: CvProfile | null;
  readonly projects: CvProject[];
  readonly username: string;
}

type CvPdfDocumentData = Omit<CvPdfData, "avatarUrl"> & { readonly avatar?: string };

type PdfMarkdownDefinitions = ReadonlyMap<string, Definition>;

function renderPdfInline(
  nodes: PhrasingContent[],
  definitions: PdfMarkdownDefinitions,
): React.ReactNode[] {
  return nodes.flatMap((node) => {
    const key = `${node.type}-${node.position?.start.offset}-${node.position?.end.offset}`;
    switch (node.type) {
      case "text":
      case "inlineCode":
        return node.value;
      case "break":
        return "\n";
      case "strong":
        return (
          <Text key={key} style={styles.markdownStrong}>
            {renderPdfInline(node.children, definitions)}
          </Text>
        );
      case "emphasis":
        return (
          <Text key={key} style={styles.markdownEmphasis}>
            {renderPdfInline(node.children, definitions)}
          </Text>
        );
      case "link": {
        const url = sanitizeUrl(node.url);
        const children = renderPdfInline(node.children, definitions);
        return url ? (
          <Link key={key} src={url} style={styles.link}>
            {children}
          </Link>
        ) : (
          children
        );
      }
      case "linkReference": {
        const definition = definitions.get(node.identifier);
        const url = definition ? sanitizeUrl(definition.url) : "";
        const children = renderPdfInline(node.children, definitions);
        return url ? (
          <Link key={key} src={url} style={styles.link}>
            {children}
          </Link>
        ) : (
          children
        );
      }
      default:
        return [];
    }
  });
}

function PdfMarkdownBlocks({
  definitions,
  nodes,
}: {
  readonly definitions: PdfMarkdownDefinitions;
  readonly nodes: RootContent[];
}) {
  const blocks = nodes.filter(
    (node) => node.type !== "definition" && node.type !== "html" && node.type !== "thematicBreak",
  );
  return blocks.map((node, index) => {
    const key = `${node.type}-${node.position?.start.offset}-${node.position?.end.offset}`;
    const previous = blocks[index - 1];
    const marginTop =
      previous?.type === "heading" && previous.depth <= markdownHeading.levels.length
        ? markdownHeading.after * pointsPerPixel
        : previous
          ? markdownBody.paragraphGap * pointsPerPixel
          : 0;

    switch (node.type) {
      case "paragraph":
      case "heading": {
        const headingStyle = node.type === "heading" ? markdownHeadingStyles[node.depth - 1] : null;
        if (headingStyle) {
          const { before, ...type } = headingStyle;
          return (
            <Text
              key={key}
              minPresenceAhead={
                index < blocks.length - 1
                  ? markdownHeading.after * pointsPerPixel + pdfBodyFontSize * bodyLineHeightRatio
                  : 0
              }
              style={{ ...type, marginTop: previous ? before : 0 }}
            >
              {renderPdfInline(node.children, definitions)}
            </Text>
          );
        }
        return (
          <Text key={key} style={[styles.markdownBlock, { marginTop }]}>
            {renderPdfInline(node.children, definitions)}
          </Text>
        );
      }
      case "list":
        return (
          <View key={key} style={{ marginTop: previous?.type === "heading" ? marginTop : 3 }}>
            {node.children.map((item, itemIndex) => (
              <View
                key={`item-${item.position?.start.offset}-${item.position?.end.offset}`}
                style={
                  itemIndex > 0
                    ? [styles.markdownListItem, styles.markdownListItemSpacing]
                    : styles.markdownListItem
                }
              >
                <Text style={[styles.markdownListMarker, styles.markdownBlock]}>
                  {node.ordered ? `${(node.start ?? 1) + itemIndex}.` : "•"}
                </Text>
                <View style={styles.markdownListContent}>
                  <PdfMarkdownBlocks definitions={definitions} nodes={item.children} />
                </View>
              </View>
            ))}
          </View>
        );
      case "blockquote":
        return (
          <View key={key} style={{ marginTop }}>
            <PdfMarkdownBlocks definitions={definitions} nodes={node.children} />
          </View>
        );
      case "code":
        return (
          <Text key={key} style={[styles.markdownBlock, { marginTop }]}>
            {node.value}
          </Text>
        );
      default:
        return null;
    }
  });
}

function PdfMarkdown({
  children,
  style,
}: {
  readonly children: string;
  readonly style?: React.ComponentProps<typeof View>["style"];
}) {
  const root = fromMarkdown(children);
  const definitions = new Map(
    root.children
      .filter((node): node is Definition => node.type === "definition")
      .map((definition) => [definition.identifier, definition]),
  );
  return (
    <View style={style}>
      <PdfMarkdownBlocks definitions={definitions} nodes={root.children} />
    </View>
  );
}

function PdfTags({
  backgroundColor,
  values,
}: {
  readonly backgroundColor: string;
  readonly values: string[];
}) {
  return (
    <View style={styles.tags}>
      {values.map((value) => (
        <View key={value} style={[styles.tag, { backgroundColor }]}>
          <Text style={styles.tagLabel}>{value}</Text>
        </View>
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
    <View style={styles.entry}>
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
  borderColor,
  children,
  title,
}: {
  readonly borderColor: string;
  readonly children: React.ReactNode;
  readonly title: string;
}) {
  return (
    <View style={styles.section}>
      <Text
        minPresenceAhead={50}
        style={[styles.sectionHeader, { borderBottomColor: borderColor }]}
      >
        {title}
      </Text>
      <View style={styles.entries}>{children}</View>
    </View>
  );
}

function CvPdfDocument({
  appearance = defaultCvPdfAppearance,
  avatar,
  certifications,
  papers = [],
  educations,
  positions,
  profile,
  projects,
  username,
}: CvPdfDocumentData) {
  const pdfTheme = cvPdfBackgrounds[appearance.background];
  const presentLabel = m.cv_present();
  const displayName = profile?.displayName?.trim() || username;
  const links = profile?.website
    ? [{ label: m.profile_form_website(), url: profile.website }, ...(profile.links ?? [])]
    : (profile?.links ?? []);
  const profileMetadata = [
    { key: "location", value: profile?.location },
    { key: "phone", value: profile?.phone },
    { key: "address", value: profile?.address },
  ].filter(({ value }) => Boolean(value));
  const dateMetadata = (value: { startDate?: string | null; endDate?: string | null }) => {
    const parts = formatCvDateRangeParts(value, presentLabel, {
      durationLabel: formatCvDuration,
    });
    return {
      durationMetadata: parts?.duration,
      metadata: parts?.dateRange,
    };
  };
  const fontText = [
    JSON.stringify({
      certifications,
      papers,
      educations,
      positions,
      profile,
      projects,
      username,
    }),
    m.profile_form_website(),
    m.cv_experience(),
    m.cv_education(),
    m.cv_projects(),
    m.cv_certifications(),
    m.cv_papers(),
    presentLabel,
    ...positions.flatMap((position) => Object.values(dateMetadata(position))),
    ...positions.map((position) => formatEmploymentType(position.employmentType)),
    ...educations.flatMap((education) => Object.values(dateMetadata(education))),
    ...projects.flatMap((project) => Object.values(dateMetadata(project))),
    ...certifications.flatMap((certification) => [
      formatCertificationDateRange(certification),
      certification.credentialId ? m.cv_credential_id({ id: certification.credentialId }) : null,
    ]),
  ]
    .filter((value): value is string => Boolean(value))
    .join("\n");
  const locale = getLocale();
  const localizedFontFamily = localizedPdfFontFamilies[locale];
  const fontFamily = localizedFontFamily
    ? [localizedFontFamily, pdfFontFamilies.full]
    : supportsPretendardPdfSubset(fontText)
      ? pdfFontFamilies.subset
      : pdfFontFamilies.full;

  return (
    <Document author={displayName} subject="Curriculum vitae" title={`${displayName} - CV`}>
      <Page
        size="A4"
        style={[styles.page, { backgroundColor: pdfTheme.backgroundColor }, { fontFamily }]}
      >
        <View>
          <View style={styles.identity}>
            {avatar ? <Image src={avatar} style={styles.identityAvatar} /> : null}
            <View style={styles.identityText}>
              <Text style={styles.name}>{displayName}</Text>
              {profile?.headline ? <Text style={styles.headline}>{profile.headline}</Text> : null}
            </View>
          </View>
          {profile?.bio ? <PdfMarkdown style={styles.bio}>{profile.bio}</PdfMarkdown> : null}
          {profileMetadata.length > 0 ? (
            <View style={styles.metadata}>
              {profileMetadata.map(({ key, value }) => (
                <Text key={key}>{value}</Text>
              ))}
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
            <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_experience()}>
              {positions.map((position) => (
                <PdfEntry
                  key={position.id}
                  {...dateMetadata(position)}
                  secondaryMetadata={position.location}
                >
                  <Text style={styles.entryTitle}>{position.company}</Text>
                  <Text style={styles.entrySubtitle}>
                    {[position.role, formatEmploymentType(position.employmentType)]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                  {position.description ? (
                    <PdfMarkdown style={styles.body}>{position.description}</PdfMarkdown>
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {educations.length > 0 ? (
            <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_education()}>
              {educations.map((education) => (
                <PdfEntry
                  key={education.id}
                  {...dateMetadata(education)}
                  secondaryMetadata={education.location}
                >
                  <Text style={styles.entryTitle}>{education.institution}</Text>
                  {education.degree || education.fieldOfStudy || education.doubleMajor ? (
                    <Text style={styles.entrySubtitle}>
                      {[
                        education.degree,
                        education.fieldOfStudy,
                        education.doubleMajor
                          ? `${m.education_form_double_major()}: ${education.doubleMajor}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  ) : null}
                  {education.description ? (
                    <PdfMarkdown style={styles.body}>{education.description}</PdfMarkdown>
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {projects.length > 0 ? (
            <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_projects()}>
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
                    <PdfMarkdown style={styles.body}>{project.description}</PdfMarkdown>
                  ) : null}
                  {project.tags?.length ? (
                    <PdfTags backgroundColor={pdfTheme.tagBackgroundColor} values={project.tags} />
                  ) : null}
                </PdfEntry>
              ))}
            </PdfSection>
          ) : null}

          {certifications.length > 0 ? (
            <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_certifications()}>
              {certifications.map((certification) => (
                <PdfEntry
                  key={certification.id}
                  metadata={formatCertificationDateRange(certification)}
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
          {papers.length > 0 ? (
            <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_papers()}>
              {papers.map((paper) => (
                <PdfEntry key={paper.id} metadata={paper.startDate}>
                  {paper.url ? (
                    <Link src={sanitizeUrl(paper.url)} style={[styles.entryTitle, styles.link]}>
                      {paper.title}
                    </Link>
                  ) : (
                    <Text style={styles.entryTitle}>{paper.title}</Text>
                  )}
                  <Text style={styles.entrySubtitle}>{paper.venue}</Text>
                  {paper.description ? (
                    <Text style={styles.entrySubtitle}>{paper.description}</Text>
                  ) : null}
                  {paper.authors ? <Text style={styles.credential}>{paper.authors}</Text> : null}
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

let cachedPdfAvatar:
  | { readonly promise: Promise<string | undefined>; readonly url: string }
  | undefined;

async function resolvePdfAvatar(avatarUrl: string | undefined) {
  if (!avatarUrl) return undefined;
  if (cachedPdfAvatar?.url === avatarUrl) return cachedPdfAvatar.promise;
  const promise = loadPdfAvatar(avatarUrl).catch(() => {
    if (cachedPdfAvatar?.promise === promise) cachedPdfAvatar = undefined;
    return undefined;
  });
  cachedPdfAvatar = { promise, url: avatarUrl };
  return promise;
}

type CvPdfExportResult = "cancelled" | "downloaded" | "shared";

async function renderCvPdfBlob(data: CvPdfData) {
  const {
    avatarUrl,
    papers = [],
    certifications,
    educations,
    positions,
    projects,
    ...documentData
  } = data;
  const avatar = await resolvePdfAvatar(avatarUrl);
  return pdf(
    <CvPdfDocument
      {...documentData}
      avatar={avatar}
      certifications={certifications.filter((item) => item.showInCv)}
      papers={papers.filter((item) => item.showInCv)}
      educations={educations.filter((item) => item.showInCv)}
      positions={positions.filter((item) => item.showInCv)}
      projects={projects.filter((item) => item.showInCv)}
    />,
  ).toBlob();
}

function isAppleTouchDevice() {
  const { maxTouchPoints, platform, userAgent } = globalThis.navigator;
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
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
  const blob = await renderCvPdfBlob(data);
  const filename = `${safeFilename(data.username)}-working.cv-${formatTimestamp(now)}.pdf`;
  const shareResult = await sharePdf(blob, filename);
  if (shareResult) return shareResult;

  downloadBlob(blob, filename);
  return "downloaded";
}
