import { Fragment, type ReactNode } from "react";
import {
  cvDescriptionFormat,
  type CvDescriptionSection,
} from "@working-cv/cv-document/description-format";
import {
  type CvSectionId,
  type CvSectionLayout,
  type CvAward,
  type CvCertification,
  type CvPaper,
  type CvEducation,
  type CvPosition,
  type CvProfile,
  type CvProject,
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
import type { PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { createCvAppearancePalette } from "~/lib/cv-appearance";
import { formatCertificationDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { cvMarkdownTypography } from "~/lib/cv-markdown-typography";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import {
  cvPdfBackgrounds,
  defaultCvPdfAppearance,
  type CvPdfAppearance,
} from "~/lib/pdf-appearance";
import { pdfFontCoverage } from "~/lib/pdf-font-coverage";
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
    flexBasis: 88,
    flexGrow: 0,
    flexShrink: 0,
    fontSize: 7.75,
    lineHeight: 1.45,
    maxWidth: 88,
    minWidth: 88,
    width: 88,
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
  readonly papers: CvPaper[];
  readonly awards: CvAward[];
  readonly educations: CvEducation[];
  readonly positions: CvPosition[];
  readonly profile: CvProfile | null;
  readonly projects: CvProject[];
  readonly sectionLayout: CvSectionLayout;
  readonly username: string;
}

type PdfMarkdownDefinitions = ReadonlyMap<string, string>;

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
      case "link":
      case "linkReference": {
        const url = sanitizeUrl(
          node.type === "link" ? node.url : (definitions.get(node.identifier.toUpperCase()) ?? ""),
        );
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
    let marginTop = previous ? markdownBody.paragraphGap * pointsPerPixel : 0;
    if (previous?.type === "heading" && previous.depth <= markdownHeading.levels.length)
      marginTop = markdownHeading.after * pointsPerPixel;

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
  const definitions = new Map<string, string>();
  function collectDefinitions(nodes: RootContent[]) {
    for (const node of nodes) {
      if (node.type === "definition") {
        const id = node.identifier.toUpperCase();
        if (!definitions.has(id)) definitions.set(id, node.url);
      } else if ("children" in node) {
        collectDefinitions(node.children);
      }
    }
  }
  collectDefinitions(root.children);
  return (
    <View style={style}>
      <PdfMarkdownBlocks definitions={definitions} nodes={root.children} />
    </View>
  );
}

function PdfDescription({
  children,
  section,
  style,
}: {
  readonly children: string | null | undefined;
  readonly section: CvDescriptionSection;
  readonly style?: React.ComponentProps<typeof View>["style"];
}) {
  if (!children) return null;
  return cvDescriptionFormat[section] === "markdown" ? (
    <PdfMarkdown style={style ?? styles.body}>{children}</PdfMarkdown>
  ) : (
    <Text style={style ?? styles.entrySubtitle}>{children}</Text>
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

export async function renderCvPdfBlob(data: CvPdfData, avatar?: Blob) {
  const { appearance = defaultCvPdfAppearance, profile, sectionLayout, username } = data;
  const certifications = data.certifications.filter((item) => item.showInCv);
  const papers = data.papers.filter((item) => item.showInCv);
  const awards = data.awards.filter((item) => item.showInCv);
  const educations = data.educations.filter((item) => item.showInCv);
  const positions = data.positions.filter((item) => item.showInCv);
  const projects = data.projects.filter((item) => item.showInCv);
  const pdfTheme = cvPdfBackgrounds[appearance.background];
  const presentLabel = m.cv_present();
  const displayName = profile?.displayName?.trim() || username;
  const links = profile?.website
    ? [{ label: m.profile_form_website(), url: profile.website }, ...(profile.links ?? [])]
    : (profile?.links ?? []);
  const profileMetadata = [
    { key: "location", value: profile?.contactLocation?.trim() },
    { key: "phone", value: profile?.phone },
    { key: "email", value: profile?.email },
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
      awards,
      educations,
      positions,
      profile,
      projects,
      username,
    }),
    profile?.website && m.profile_form_website(),
    positions.length && m.cv_experience(),
    educations.length && m.cv_education(),
    educations.some((item) => item.doubleMajor) && m.education_form_double_major(),
    projects.some((item) => item.section !== "openSource") && m.cv_projects(),
    projects.some((item) => item.section === "openSource") && m.cv_open_source(),
    certifications.length && m.cv_certifications(),
    papers.length && m.cv_papers(),
    awards.length && m.cv_awards(),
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
  const { cjkCodePoints, needsFullPretendard } = pdfFontCoverage(fontText);
  const localizedFont = localizedPdfFontFamilies[getLocale()];
  const fontFamily: string[] = [];
  async function includeNoto(family: string) {
    if (cjkCodePoints.size === 0 || fontFamily.includes(family)) return;
    const source = Font.getFont({ fontFamily: family });
    await source.load();
    const missing = cjkCodePoints.size;
    for (const codePoint of cjkCodePoints) {
      if (source.data?.hasGlyphForCodePoint(codePoint)) cjkCodePoints.delete(codePoint);
    }
    if (cjkCodePoints.size < missing) fontFamily.push(family);
  }
  if (localizedFont) await includeNoto(localizedFont);
  await includeNoto(pdfFontFamilies.ja);
  await includeNoto(pdfFontFamilies["zh-Hans"]);
  await includeNoto(pdfFontFamilies["zh-Hant"]);
  const pretendard =
    needsFullPretendard || cjkCodePoints.size > 0 ? pdfFontFamilies.full : pdfFontFamilies.subset;
  if (localizedFont) fontFamily.push(pretendard);
  else fontFamily.unshift(pretendard);

  const recognitions = [
    {
      section: "papers",
      title: m.cv_papers(),
      items: papers.map((item) => ({ ...item, organization: item.venue })),
    },
    {
      section: "awards",
      title: m.cv_awards(),
      items: awards.map((item) => ({ ...item, organization: item.issuer, authors: null })),
    },
  ];

  const renderProjects = (section: "projects" | "openSource") => {
    const items = projects.filter((project) => (project.section ?? "projects") === section);
    const isOpenSource = section === "openSource";
    return items.length > 0 ? (
      <PdfSection
        borderColor={pdfTheme.borderColor}
        title={isOpenSource ? m.cv_open_source() : m.cv_projects()}
      >
        {items.map((project) => (
          <PdfEntry key={project.id} {...dateMetadata(project)} secondaryMetadata={project.kind}>
            {project.url ? (
              <Link src={sanitizeUrl(project.url)} style={[styles.entryTitle, styles.link]}>
                {project.title}
              </Link>
            ) : (
              <Text style={styles.entryTitle}>{project.title}</Text>
            )}
            <PdfDescription section={section}>{project.description}</PdfDescription>
            {project.tags?.length ? (
              <PdfTags backgroundColor={pdfTheme.tagBackgroundColor} values={project.tags} />
            ) : null}
          </PdfEntry>
        ))}
      </PdfSection>
    ) : null;
  };
  const renderRecognition = (id: "papers" | "awards") => {
    const recognition = recognitions.find(({ section }) => section === id);
    if (!recognition) return null;
    const { items, title } = recognition;
    return items.length > 0 ? (
      <PdfSection borderColor={pdfTheme.borderColor} key={title} title={title}>
        {items.map((item) => (
          <PdfEntry key={item.id} metadata={item.startDate}>
            {item.url ? (
              <Link src={sanitizeUrl(item.url)} style={[styles.entryTitle, styles.link]}>
                {item.title}
              </Link>
            ) : (
              <Text style={styles.entryTitle}>{item.title}</Text>
            )}
            {item.organization ? (
              <Text style={styles.entrySubtitle}>{item.organization}</Text>
            ) : null}
            <PdfDescription section={id}>{item.description}</PdfDescription>
            {item.authors ? <Text style={styles.credential}>{item.authors}</Text> : null}
          </PdfEntry>
        ))}
      </PdfSection>
    ) : null;
  };
  const sections = {
    positions: () =>
      positions.length > 0 ? (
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
              <PdfDescription section="positions">{position.description}</PdfDescription>
            </PdfEntry>
          ))}
        </PdfSection>
      ) : null,
    educations: () =>
      educations.length > 0 ? (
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
              <PdfDescription section="educations">{education.description}</PdfDescription>
            </PdfEntry>
          ))}
        </PdfSection>
      ) : null,
    projects: () => renderProjects("projects"),
    certifications: () =>
      certifications.length > 0 ? (
        <PdfSection borderColor={pdfTheme.borderColor} title={m.cv_certifications()}>
          {certifications.map((certification) => (
            <PdfEntry key={certification.id} metadata={formatCertificationDateRange(certification)}>
              {certification.url ? (
                <Link src={sanitizeUrl(certification.url)} style={[styles.entryTitle, styles.link]}>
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
      ) : null,
    papers: () => renderRecognition("papers"),
    awards: () => renderRecognition("awards"),
    openSource: () => renderProjects("openSource"),
  } satisfies Record<CvSectionId, () => ReactNode>;
  return pdf(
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
          <PdfDescription section="profile" style={styles.bio}>
            {profile?.bio}
          </PdfDescription>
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
          {sectionLayout.map(({ id, enabled }) =>
            enabled ? <Fragment key={id}>{sections[id]()}</Fragment> : null,
          )}
        </View>
      </Page>
    </Document>,
  ).toBlob();
}
