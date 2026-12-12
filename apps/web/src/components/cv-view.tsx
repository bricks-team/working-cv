import { DialogLoadingSkeleton } from "~/components/dialog-loading-skeleton";
import {
  cvContactLocation,
  resolveCvSectionLayout,
  type CvSectionId,
  type CvSectionLayout,
  type CvAward,
  type CvCertification,
  type CvPaper,
  type CvGalleryImage,
  type CvEducation,
  type CvPosition,
  type CvProfile,
  type CvProject,
  type CvAppearance,
} from "@working-cv/cv-document";
import { ExternalLinkIcon, PencilIcon } from "@working-cv/icon";
import {
  Avatar,
  Badge,
  Box,
  badgeClassNames,
  cn,
  EmptyState,
  Flex,
  Grid,
  HStack,
  IconButton,
  Tooltip,
  VStack,
} from "@working-cv/design-system";
import {
  Fragment,
  lazy,
  Suspense,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { formatCertificationDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import { ResumeMarkdown } from "~/components/resume-markdown";
import { ExperienceTimeline } from "~/components/experience-timeline";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { cvImageUrl } from "~/lib/browser-api/client";
import { createCvAppearancePalette, defaultCvAppearance } from "~/lib/cv-appearance";

const PROTOCOL_RE = /^https?:\/\//;
const CvImageLightbox = lazy(async () => ({
  default: (await import("~/components/cv-image-lightbox")).CvImageLightbox,
}));

export type CvSection = "profile" | CvSectionId;

interface EditButtonProps {
  label: string;
  onClick: () => void;
}

function EditButton({ label, onClick }: EditButtonProps) {
  return (
    <IconButton
      aria-label={label}
      icon={<PencilIcon />}
      onClick={onClick}
      size="small"
      type="button"
    />
  );
}

interface CvViewProps {
  appearance?: CvAppearance;
  avatarUrl?: string;
  certifications?: CvCertification[];
  papers?: CvPaper[];
  awards?: CvAward[];
  editable?: boolean;
  layout?: "page" | "workspace" | "dialog";
  privateImages?: boolean;
  localImageUrls?: Readonly<Record<string, string>>;
  educations?: CvEducation[];
  onEditSection?: (section: CvSection) => void;
  positions: CvPosition[];
  profile: CvProfile | null;
  projects: CvProject[];
  sectionLayout?: CvSectionLayout;
  username: string;
  shareToken?: string;
}

export function CvView({
  appearance = defaultCvAppearance,
  avatarUrl,
  certifications = [],
  papers = [],
  awards = [],
  educations = [],
  profile,
  positions,
  projects,
  sectionLayout,
  username,
  shareToken,
  editable = false,
  layout = "page",
  privateImages = editable,
  localImageUrls,
  onEditSection,
}: CvViewProps) {
  const profileHeadingId = useId();
  const links = profile?.links ?? [];
  const profileLinks = (
    profile?.website ? [{ label: m.profile_form_website(), url: profile.website }, ...links] : links
  ).map((link) => ({ ...link, hostname: linkHostname(link.url) }));
  const profileMetadata = [
    { kind: "location" as const, value: cvContactLocation(profile) },
    { kind: "phone" as const, value: profile?.phone },
    { kind: "email" as const, value: profile?.email },
  ].filter(({ value }) => Boolean(value));
  const hasPositions = positions.length > 0;
  const hasEducations = educations.length > 0;
  const hasCertifications = certifications.length > 0;
  const showPositions = hasPositions || editable;
  const showEducations = hasEducations || editable;
  const showCertifications = hasCertifications || editable;
  const recognitions = [
    {
      section: "papers" as const,
      items: papers.map((item) => ({ ...item, organization: item.venue })),
      title: m.cv_papers(),
      editLabel: m.cv_manage_papers(),
      emptyLabel: m.cv_empty_papers(),
    },
    {
      section: "awards" as const,
      items: awards.map((item) => ({ ...item, organization: item.issuer, authors: null })),
      title: m.cv_awards(),
      editLabel: m.cv_manage_awards(),
      emptyLabel: m.cv_empty_awards(),
    },
  ];
  const appearanceTheme = createCvAppearancePalette(appearance.backgroundColor);
  const appearanceStyle = {
    "--cv-background": appearance.backgroundColor,
    "--background-layer": appearance.backgroundColor,
    "--background-layer-elevated": appearance.backgroundColor,
    "--background-neutral": appearanceTheme.subtleSurfaceColor,
    "--background-neutral-hover": appearanceTheme.subtleSurfaceColor,
    "--background-neutral-weak": appearanceTheme.subtleSurfaceColor,
    "--background-neutral-weak-hover": appearanceTheme.subtleSurfaceColor,
    "--color-border": appearanceTheme.borderColor,
    "--color-divider": appearanceTheme.borderColor,
    "--color-surface-subtle": appearanceTheme.subtleSurfaceColor,
    "--color-text-primary": appearanceTheme.primaryTextColor,
    "--color-text-secondary": appearanceTheme.secondaryTextColor,
    "--color-text-tertiary": appearanceTheme.tertiaryTextColor,
    "--foreground-muted": appearanceTheme.secondaryTextColor,
    "--foreground-neutral": appearanceTheme.primaryTextColor,
    "--foreground-placeholder": appearanceTheme.tertiaryTextColor,
    "--stroke-neutral": appearanceTheme.borderColor,
    "--stroke-neutral-muted": appearanceTheme.borderColor,
    backgroundColor: appearance.backgroundColor,
  } as CSSProperties;

  const renderProjects = (section: "projects" | "openSource") => {
    const items = projects.filter((project) => (project.section ?? "projects") === section);
    const isOpenSource = section === "openSource";
    return items.length > 0 || editable ? (
      <CvEntriesSection
        editLabel={isOpenSource ? m.cv_manage_open_source() : m.cv_manage_projects()}
        editable={editable}
        emptyLabel={isOpenSource ? m.cv_empty_open_source() : m.cv_empty_projects()}
        hasItems={items.length > 0}
        onEdit={() => onEditSection?.(section)}
        title={isOpenSource ? m.cv_open_source() : m.cv_projects()}
      >
        {items.map((project) => (
          <CvEntry
            key={project.id}
            {...formatCvEntryDateMetadata(project, m.cv_present())}
            secondaryMetadata={project.kind}
          >
            <h3 className="break-words font-medium text-base text-text-primary leading-snug">
              {project.url ? (
                <a
                  className="underline decoration-text-secondary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-secondary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                  href={sanitizeUrl(project.url)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {project.title}
                </a>
              ) : (
                project.title
              )}
            </h3>
            {project.description ? (
              <ResumeMarkdown className="mt-2">{project.description}</ResumeMarkdown>
            ) : null}
            {project.images?.length ? (
              <CvImageGallery
                images={project.images}
                privateImages={privateImages}
                localImageUrls={localImageUrls}
                title={project.title}
                username={username}
                shareToken={shareToken}
              />
            ) : null}
            {project.tags && project.tags.length > 0 ? (
              <Flex className="mt-3" gap="x1.5" wrap="wrap">
                {withUniqueKey(project.tags).map(({ key, value: tag }) => (
                  <Badge key={key} title={tag}>
                    {tag}
                  </Badge>
                ))}
              </Flex>
            ) : null}
          </CvEntry>
        ))}
      </CvEntriesSection>
    ) : null;
  };
  const renderRecognition = (id: "papers" | "awards") => {
    const recognition = recognitions.find(({ section }) => section === id);
    if (!recognition) return null;
    const { section, items, title, editLabel, emptyLabel } = recognition;
    return items.length > 0 || editable ? (
      <CvEntriesSection
        key={section}
        editLabel={editLabel}
        editable={editable}
        emptyStateClassName="px-dimension-6"
        emptyLabel={emptyLabel}
        hasItems={items.length > 0}
        onEdit={() => onEditSection?.(section)}
        title={title}
      >
        {items.map((item) => (
          <CvEntry key={item.id} metadata={item.startDate}>
            <h3 className="break-words font-medium text-base text-text-primary leading-snug">
              {item.url ? (
                <a
                  className="underline decoration-text-secondary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-secondary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                  href={sanitizeUrl(item.url)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {item.title}
                </a>
              ) : (
                item.title
              )}
            </h3>
            <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
              {item.organization}
            </p>
            {item.description && section === "awards" ? (
              <ResumeMarkdown className="mt-2">{item.description}</ResumeMarkdown>
            ) : null}
            {item.description && section !== "awards" ? (
              <p className="whitespace-pre-wrap break-words text-sm text-text-secondary">
                {item.description}
              </p>
            ) : null}
            {item.authors ? (
              <p className="mt-2 break-words text-xs text-text-tertiary leading-relaxed">
                {item.authors}
              </p>
            ) : null}
          </CvEntry>
        ))}
      </CvEntriesSection>
    ) : null;
  };
  const sections = {
    positions: () =>
      showPositions ? (
        <CvEntriesSection
          editLabel={m.cv_manage_experience()}
          editable={editable}
          emptyLabel={m.cv_empty_experience()}
          hasItems={hasPositions}
          onEdit={() => onEditSection?.("positions")}
          summary={
            profile?.showExperienceTimeline && hasPositions ? (
              <ExperienceTimeline positions={positions} />
            ) : null
          }
          title={m.cv_experience()}
        >
          {positions.map((position) => (
            <CvEntry
              key={position.id}
              {...formatCvEntryDateMetadata(position, m.cv_present())}
              secondaryMetadata={position.location}
            >
              <div
                className="min-w-0 truncate sm:overflow-visible sm:whitespace-normal"
                data-public-cv-entry-heading=""
              >
                <h3 className="inline font-medium text-base text-text-primary leading-snug sm:block sm:break-words">
                  {position.company}
                </h3>
                <span aria-hidden="true" className="inline text-text-tertiary text-xs sm:hidden">
                  {" · "}
                </span>
                <p
                  className="inline text-sm text-text-secondary leading-relaxed sm:mt-dimension-0-5 sm:block sm:break-words"
                  data-public-cv-entry-role=""
                >
                  {[position.role, formatEmploymentType(position.employmentType)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {position.description ? (
                <ResumeMarkdown className="mt-2">{position.description}</ResumeMarkdown>
              ) : null}
              {position.images?.length ? (
                <CvImageGallery
                  images={position.images}
                  privateImages={privateImages}
                  localImageUrls={localImageUrls}
                  title={position.company}
                  username={username}
                  shareToken={shareToken}
                />
              ) : null}
            </CvEntry>
          ))}
        </CvEntriesSection>
      ) : null,
    educations: () =>
      showEducations ? (
        <CvEntriesSection
          editLabel={m.cv_manage_education()}
          editable={editable}
          emptyLabel={m.cv_empty_education()}
          hasItems={hasEducations}
          onEdit={() => onEditSection?.("educations")}
          title={m.cv_education()}
        >
          {educations.map((education) => (
            <CvEntry
              key={education.id}
              {...formatCvEntryDateMetadata(education, m.cv_present())}
              secondaryMetadata={education.location}
            >
              <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                {education.institution}
              </h3>
              {education.degree || education.fieldOfStudy || education.doubleMajor ? (
                <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
                  {[
                    education.degree,
                    education.fieldOfStudy,
                    education.doubleMajor
                      ? `${m.education_form_double_major()}: ${education.doubleMajor}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              {education.description ? (
                <ResumeMarkdown className="mt-2">{education.description}</ResumeMarkdown>
              ) : null}
            </CvEntry>
          ))}
        </CvEntriesSection>
      ) : null,
    projects: () => renderProjects("projects"),
    certifications: () =>
      showCertifications ? (
        <CvEntriesSection
          editLabel={m.cv_manage_certifications()}
          editable={editable}
          emptyStateClassName="px-dimension-6"
          emptyLabel={m.cv_empty_certifications()}
          hasItems={hasCertifications}
          onEdit={() => onEditSection?.("certifications")}
          title={m.cv_certifications()}
        >
          {certifications.map((certification) => (
            <CvEntry key={certification.id} metadata={formatCertificationDateRange(certification)}>
              <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                {certification.url ? (
                  <a
                    className="underline decoration-text-secondary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-secondary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                    href={sanitizeUrl(certification.url)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {certification.name}
                  </a>
                ) : (
                  certification.name
                )}
              </h3>
              <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
                {certification.issuer}
              </p>
              {certification.credentialId ? (
                <p className="mt-2 break-words text-xs text-text-tertiary leading-relaxed">
                  {m.cv_credential_id({ id: certification.credentialId })}
                </p>
              ) : null}
            </CvEntry>
          ))}
        </CvEntriesSection>
      ) : null,
    papers: () => renderRecognition("papers"),
    awards: () => renderRecognition("awards"),
    openSource: () => renderProjects("openSource"),
  } satisfies Record<CvSectionId, () => ReactNode>;
  return (
    <Flex
      className={cn(
        "relative isolate mx-auto w-full max-w-4xl min-w-0 gap-10 px-global-gutter py-dimension-10 sm:gap-14 sm:px-dimension-8",
        layout === "dialog" ? "rounded-container" : "min-h-svh sm:py-20 lg:px-0 lg:py-24",
        layout === "page" &&
          "before:pointer-events-none before:fixed before:inset-0 before:-z-[1] before:bg-[var(--cv-background)] before:content-['']",
      )}
      data-cv-theme={appearance.backgroundColor}
      data-public-cv=""
      direction="column"
      style={appearanceStyle}
    >
      <Flex
        aria-labelledby={profileHeadingId}
        align="start"
        as="section"
        className="relative w-full min-w-0 text-left"
        data-public-cv-profile=""
        direction="column"
      >
        {editable ? (
          <Box className="absolute -top-2 -right-2">
            <EditButton label={m.cv_edit_profile()} onClick={() => onEditSection?.("profile")} />
          </Box>
        ) : null}
        <HStack align="center" className="min-w-0" data-public-cv-identity="" gap="x3">
          {avatarUrl ? (
            <Avatar className="ring-1 ring-stroke-neutral-muted" size="56">
              <Avatar.Image alt="" src={avatarUrl} />
              <Avatar.Fallback>
                {(profile?.displayName ?? username).charAt(0).toUpperCase()}
              </Avatar.Fallback>
            </Avatar>
          ) : null}
          <Box className="min-w-0 flex-1">
            <h1
              className="w-full max-w-full break-words text-balance font-semibold text-2xl text-text-primary leading-[1.2] tracking-tight sm:text-3xl"
              id={profileHeadingId}
            >
              {profile?.displayName ?? username}
            </h1>
            {profile?.headline ? (
              <p className="w-full text-pretty break-words text-sm text-text-secondary leading-snug sm:text-base">
                {profile.headline}
              </p>
            ) : null}
          </Box>
        </HStack>
        {profile?.bio ? (
          <ResumeMarkdown className="mt-dimension-4 text-pretty sm:mt-dimension-5 sm:text-base">
            {profile.bio}
          </ResumeMarkdown>
        ) : null}

        {profileMetadata.length > 0 ? (
          <Flex
            align="baseline"
            className="mt-dimension-4 w-full text-sm text-text-secondary leading-relaxed sm:mt-dimension-5"
            data-public-cv-profile-metadata=""
            gap="x1.5"
            justify="start"
            wrap="wrap"
          >
            {profileMetadata.map(({ kind, value }) => (
              <span className="min-w-0 max-w-full break-words text-text-tertiary" key={kind}>
                {kind !== "location" && value ? (
                  <a
                    className="underline decoration-text-tertiary underline-offset-4"
                    href={
                      kind === "phone"
                        ? `tel:${value}`
                        : `mailto:${encodeURIComponent(value).replace("%40", "@")}`
                    }
                  >
                    {value}
                  </a>
                ) : (
                  value
                )}
              </span>
            ))}
          </Flex>
        ) : null}

        {profileLinks.length > 0 ? (
          <Tooltip.Provider delay={250}>
            <Flex
              className="mt-dimension-3 min-w-0"
              data-public-cv-supporting-details=""
              gap="x1.5"
              wrap="wrap"
            >
              {withUniqueKey(profileLinks, (link) => `${link.label}:${link.url}`).map(
                ({ key, value: link }) => {
                  let displayLabel = link.hostname;
                  if (
                    profileLinks.some((other) => other !== link && other.hostname === link.hostname)
                  ) {
                    displayLabel = link.label.trim();
                    if (
                      !displayLabel ||
                      profileLinks.some(
                        (other) => other !== link && other.label.trim() === displayLabel,
                      )
                    ) {
                      displayLabel = formatLinkLabel(link.url);
                    }
                  }
                  return (
                    <PublicLinkMention
                      key={key}
                      label={link.label}
                      url={link.url}
                      displayLabel={displayLabel}
                    />
                  );
                },
              )}
            </Flex>
          </Tooltip.Provider>
        ) : null}
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-12 sm:gap-16">
          {resolveCvSectionLayout(sectionLayout).map(({ id, enabled }) =>
            enabled ? <Fragment key={id}>{sections[id]()}</Fragment> : null,
          )}
        </VStack>
      </Box>
    </Flex>
  );
}

function CvImageGallery({
  images,
  privateImages,
  localImageUrls,
  title,
  username,
  shareToken,
}: {
  readonly images: readonly CvGalleryImage[];
  readonly privateImages: boolean;
  readonly localImageUrls?: Readonly<Record<string, string>>;
  readonly title: string;
  readonly username: string;
  readonly shareToken?: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const source = (image: CvGalleryImage) =>
    localImageUrls?.[image.id] ??
    cvImageUrl(
      image.id,
      privateImages ? undefined : username,
      privateImages ? undefined : shareToken,
    );
  return (
    <>
      <Grid className="mt-dimension-3 grid-cols-3" gap="x2">
        {withUniqueKey(images, (image) => image.id).map(({ key, value: image }, index) => (
          <button
            aria-label={m.cv_gallery_open({ index: index + 1, title })}
            className="aspect-[4/3] cursor-zoom-in overflow-hidden rounded-container bg-background-neutral-weak outline-none transition-opacity duration-fast hover:opacity-90 focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none select-none"
            key={key}
            onClick={() => setActiveIndex(index)}
            type="button"
          >
            <img
              alt=""
              className="size-full object-cover"
              decoding="async"
              height={image.height}
              loading="lazy"
              src={source(image)}
              width={image.width}
            />
          </button>
        ))}
      </Grid>
      {activeIndex === null ? null : (
        <Suspense fallback={<DialogLoadingSkeleton label={m.cv_gallery_label()} />}>
          <CvImageLightbox
            images={images}
            imageUrls={images.map(source)}
            initialIndex={activeIndex}
            onClose={() => setActiveIndex(null)}
            title={title}
          />
        </Suspense>
      )}
    </>
  );
}

function CvEntriesSection({
  children,
  editable,
  editLabel,
  emptyLabel,
  emptyStateClassName,
  hasItems,
  onEdit,
  summary,
  title,
}: {
  readonly children: ReactNode;
  readonly editable: boolean;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly emptyStateClassName?: string;
  readonly hasItems: boolean;
  readonly onEdit: () => void;
  readonly summary?: ReactNode;
  readonly title: string;
}) {
  return (
    <section data-public-cv-section="">
      <CvSectionHeader
        action={editable ? <EditButton label={editLabel} onClick={onEdit} /> : null}
        title={title}
      />
      {summary ? <Box className="mb-7 empty:hidden sm:mb-9">{summary}</Box> : null}
      {hasItems ? (
        <VStack className="gap-7 sm:gap-8">{children}</VStack>
      ) : (
        <EmptyState
          className={cn("items-center text-center", emptyStateClassName)}
          title={emptyLabel}
        />
      )}
    </section>
  );
}

function CvSectionHeader({
  action,
  title,
}: {
  readonly action?: ReactNode;
  readonly title: string;
}) {
  return (
    <HStack
      align="center"
      className="mb-dimension-5 border-stroke-neutral-muted border-b pb-dimension-3"
      gap="x3"
      justify="between"
    >
      <h2 className="font-semibold text-sm text-text-primary tracking-tight">{title}</h2>
      {action}
    </HStack>
  );
}

function formatLinkLabel(url: string) {
  return url.replace(PROTOCOL_RE, "").replace(/\/$/, "");
}

function linkHostname(url: string) {
  try {
    const parsed = new URL(PROTOCOL_RE.test(url) ? url : `https://${url}`);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return formatLinkLabel(url);
  }
}

function PublicLinkMention({
  label,
  url,
  displayLabel,
}: {
  readonly label: string;
  readonly url: string;
  readonly displayLabel: string;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <a
            aria-label={m.cv_external_link_accessible_label({
              label,
              url: formatLinkLabel(url),
            })}
            className={cn(
              badgeClassNames({ variant: "outline" }),
              "group/link max-w-40 gap-dimension-1 outline-none transition-[background-color,color] duration-fast ease-easing-standard focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color [@media(hover:hover)]:hover:bg-background-neutral-weak-hover [@media(hover:hover)]:hover:text-text-primary motion-reduce:transition-none",
            )}
            data-public-cv-link=""
            href={sanitizeUrl(url)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span className="min-w-0 truncate" data-public-cv-link-label="">
              {displayLabel}
            </span>
            <ExternalLinkIcon
              aria-hidden="true"
              className="size-3 shrink-0 text-text-tertiary transition-colors duration-fast ease-easing-standard [@media(hover:hover)]:group-hover/link:text-text-secondary motion-reduce:transition-none"
              data-public-cv-external-icon=""
              size={12}
            />
          </a>
        }
      />
      <Tooltip.Content className="max-w-72 break-all" side="top">
        <Tooltip.Arrow className="fill-background-brand [&>svg]:h-2 [&>svg]:w-3" />
        {label} · {formatLinkLabel(url)}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

function CvEntry({
  children,
  durationMetadata,
  metadata,
  secondaryMetadata,
}: {
  readonly children: ReactNode;
  readonly durationMetadata?: string | null;
  readonly metadata?: string | null;
  readonly secondaryMetadata?: string | null;
}) {
  const mobileDateRange = metadata?.replace(" – ", " - ");

  return (
    <Grid
      as="article"
      className="gap-y-dimension-2 sm:grid-cols-[var(--cv-entry-metadata-width)_minmax(0,1fr)] sm:gap-x-dimension-8"
      data-public-cv-entry=""
    >
      <Box className="min-w-0">
        <Box
          className="flex min-w-0 flex-wrap items-baseline gap-x-dimension-1 text-text-secondary text-xs leading-5 sm:hidden"
          data-public-cv-entry-mobile-metadata=""
        >
          {mobileDateRange ? (
            <span className="tabular-nums">
              {mobileDateRange}
              {durationMetadata ? ` (${durationMetadata})` : null}
            </span>
          ) : null}
          {secondaryMetadata && (mobileDateRange || durationMetadata) ? (
            <span aria-hidden="true" className="text-text-tertiary">
              ·
            </span>
          ) : null}
          {secondaryMetadata ? (
            <span className="min-w-0 break-words text-text-tertiary">{secondaryMetadata}</span>
          ) : null}
        </Box>
        <Box className="hidden min-w-0 flex-col text-text-secondary text-xs leading-5 sm:flex">
          {metadata ? <span className="tabular-nums whitespace-nowrap">{metadata}</span> : null}
          {durationMetadata ? (
            <span className="tabular-nums text-text-tertiary" data-public-cv-entry-duration="">
              ({durationMetadata})
            </span>
          ) : null}
          {secondaryMetadata ? (
            <span className="min-w-0 break-words text-text-tertiary">{secondaryMetadata}</span>
          ) : null}
        </Box>
      </Box>
      <Box className="min-w-0" data-public-cv-entry-content="">
        {children}
      </Box>
    </Grid>
  );
}

function formatCvEntryDateMetadata(
  range: { readonly endDate?: string | null; readonly startDate?: string | null },
  presentLabel: string,
) {
  const parts = formatCvDateRangeParts(range, presentLabel, {
    durationLabel: formatCvDuration,
  });
  return {
    durationMetadata: parts?.duration,
    metadata: parts?.dateRange,
  };
}
