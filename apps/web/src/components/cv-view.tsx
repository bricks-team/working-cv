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
import { lazy, Suspense, useId, useState, type CSSProperties, type ReactNode } from "react";
import type {
  CertificationData,
  CvGalleryImage,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import { formatCvDateRange, formatCvDateRangeParts } from "~/lib/cv-date";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import { ResumeMarkdown } from "~/components/resume-markdown";
import { ExperienceTimeline } from "~/components/experience-timeline";
import { formatEmploymentType } from "~/lib/employment-type";
import { formatCvDuration } from "~/lib/i18n/cv-duration";
import { cvImageUrl } from "~/lib/browser-api/client";
import {
  cvAppearanceBackgrounds,
  defaultCvAppearance,
  type CvAppearance,
} from "~/lib/cv-appearance";

const PROTOCOL_RE = /^https?:\/\//;
const CvImageLightbox = lazy(async () => ({
  default: (await import("~/components/cv-image-lightbox")).CvImageLightbox,
}));

export type CvSection = "certifications" | "educations" | "positions" | "profile" | "projects";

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
  certifications?: CertificationData[];
  editable?: boolean;
  educations?: EducationData[];
  onEditSection?: (section: CvSection) => void;
  positions: PositionData[];
  profile: ProfileData | null;
  projects: ProjectData[];
  username: string;
}

export function CvView({
  appearance = defaultCvAppearance,
  avatarUrl,
  certifications = [],
  educations = [],
  profile,
  positions,
  projects,
  username,
  editable = false,
  onEditSection,
}: CvViewProps) {
  const profileHeadingId = useId();
  const links = profile?.links ?? [];
  const profileLinks = profile?.website
    ? [{ label: m.profile_form_website(), url: profile.website }, ...links]
    : links;
  const profileMetadata = [
    { kind: "location" as const, value: profile?.location },
    { kind: "phone" as const, value: profile?.phone },
    { kind: "address" as const, value: profile?.address },
  ].filter(({ value }) => Boolean(value));
  const hasPositions = positions.length > 0;
  const hasEducations = educations.length > 0;
  const hasProjects = projects.length > 0;
  const hasCertifications = certifications.length > 0;
  const showPositions = hasPositions || editable;
  const showEducations = hasEducations || editable;
  const showProjects = hasProjects || editable;
  const showCertifications = hasCertifications || editable;
  const appearanceTheme = cvAppearanceBackgrounds[appearance.background];
  const appearanceStyle = {
    "--cv-background": appearanceTheme.backgroundColor,
    "--background-layer": appearanceTheme.backgroundColor,
    "--background-layer-elevated": appearanceTheme.backgroundColor,
    "--background-neutral": appearanceTheme.tagBackgroundColor,
    "--background-neutral-hover": appearanceTheme.tagBackgroundColor,
    "--background-neutral-weak": appearanceTheme.tagBackgroundColor,
    "--background-neutral-weak-hover": appearanceTheme.tagBackgroundColor,
    "--color-border": `color-mix(in srgb, ${appearanceTheme.decorationColor} 38%, transparent)`,
    "--color-divider": `color-mix(in srgb, ${appearanceTheme.decorationColor} 58%, transparent)`,
    "--color-surface-subtle": appearanceTheme.tagBackgroundColor,
    "--color-text-primary": "#242321",
    "--color-text-secondary": "#625F5A",
    "--color-text-tertiary": "#7A756F",
    "--foreground-muted": "#625F5A",
    "--foreground-neutral": "#242321",
    "--foreground-placeholder": "#7A756F",
    "--stroke-neutral": `color-mix(in srgb, ${appearanceTheme.decorationColor} 38%, transparent)`,
    "--stroke-neutral-muted": `color-mix(in srgb, ${appearanceTheme.decorationColor} 58%, transparent)`,
    backgroundColor: appearanceTheme.backgroundColor,
  } as CSSProperties;
  return (
    <Flex
      className={cn(
        "relative isolate mx-auto min-h-svh w-full max-w-4xl min-w-0 gap-10 px-global-gutter py-dimension-10 before:pointer-events-none before:fixed before:inset-0 before:-z-[1] before:bg-[var(--cv-background)] before:content-[''] sm:gap-14 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24",
      )}
      data-cv-appearance={appearance.background}
      data-public-cv=""
      direction="column"
      style={appearanceStyle}
    >
      <CvViewDecoration appearance={appearance} />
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
              <span
                className="min-w-0 max-w-full break-words text-text-tertiary opacity-80"
                key={kind}
              >
                {kind === "phone" ? (
                  <a
                    className="underline decoration-text-tertiary underline-offset-4"
                    href={`tel:${value}`}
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
                ({ key, value: link }) => (
                  <PublicLinkMention key={key} label={link.label} url={link.url} />
                ),
              )}
            </Flex>
          </Tooltip.Provider>
        ) : null}
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-12 sm:gap-16">
          {showPositions ? (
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
                    <span
                      aria-hidden="true"
                      className="inline text-text-tertiary text-xs sm:hidden"
                    >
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
                    <ResumeMarkdown className="mt-2 text-text-secondary">
                      {position.description}
                    </ResumeMarkdown>
                  ) : null}
                  {position.images?.length ? (
                    <CvImageGallery
                      images={position.images}
                      privateImages={editable}
                      title={position.company}
                      username={username}
                    />
                  ) : null}
                </CvEntry>
              ))}
            </CvEntriesSection>
          ) : null}

          {showEducations ? (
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
                  {education.degree || education.fieldOfStudy ? (
                    <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
                      {[education.degree, education.fieldOfStudy].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                  {education.description ? (
                    <ResumeMarkdown className="mt-2 text-text-secondary">
                      {education.description}
                    </ResumeMarkdown>
                  ) : null}
                </CvEntry>
              ))}
            </CvEntriesSection>
          ) : null}

          {showProjects ? (
            <CvEntriesSection
              editLabel={m.cv_manage_projects()}
              editable={editable}
              emptyLabel={m.cv_empty_projects()}
              hasItems={hasProjects}
              onEdit={() => onEditSection?.("projects")}
              title={m.cv_projects()}
            >
              {projects.map((project) => (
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
                    <ResumeMarkdown className="mt-2 text-text-secondary">
                      {project.description}
                    </ResumeMarkdown>
                  ) : null}
                  {project.images?.length ? (
                    <CvImageGallery
                      images={project.images}
                      privateImages={editable}
                      title={project.title}
                      username={username}
                    />
                  ) : null}
                  {project.tags && project.tags.length > 0 ? (
                    <Flex className="mt-3" gap="x1.5" wrap="wrap">
                      {project.tags.map((tag) => (
                        <Badge key={tag} title={tag}>
                          {tag}
                        </Badge>
                      ))}
                    </Flex>
                  ) : null}
                </CvEntry>
              ))}
            </CvEntriesSection>
          ) : null}

          {showCertifications ? (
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
                <CvEntry
                  key={certification.id}
                  metadata={formatCvDateRange(certification, m.cv_no_expiration())}
                >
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
          ) : null}
        </VStack>
      </Box>
    </Flex>
  );
}

function CvViewDecoration({ appearance }: { readonly appearance: CvAppearance }) {
  if (appearance.decoration === "none") return null;
  const color = cvAppearanceBackgrounds[appearance.background].decorationColor;

  if (appearance.decoration === "frame") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none fixed inset-dimension-2 rounded-overlay border sm:inset-dimension-4"
        data-cv-appearance-decoration="frame"
        style={{ borderColor: color }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none fixed top-dimension-5 end-dimension-5 grid grid-cols-3 gap-dimension-1 opacity-80 sm:top-dimension-8 sm:end-dimension-8"
      data-cv-appearance-decoration="dots"
    >
      {Array.from({ length: 9 }, (_, index) => (
        <span
          className="size-dimension-1 rounded-pill"
          key={index}
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

function CvImageGallery({
  images,
  privateImages,
  title,
  username,
}: {
  readonly images: readonly CvGalleryImage[];
  readonly privateImages: boolean;
  readonly title: string;
  readonly username: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const source = (image: CvGalleryImage) =>
    cvImageUrl(image.id, privateImages ? undefined : username);
  return (
    <>
      <Grid className="mt-dimension-3 grid-cols-3" gap="x2">
        {images.map((image, index) => (
          <button
            aria-label={m.cv_gallery_open({ index: index + 1, title })}
            className="aspect-[4/3] cursor-zoom-in overflow-hidden rounded-container bg-background-neutral-weak outline-none transition-opacity duration-fast hover:opacity-90 focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none"
            key={image.id}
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
        <Suspense fallback={null}>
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
      {summary ? <Box className="mb-7 sm:mb-9">{summary}</Box> : null}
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

function faviconUrl(url: string) {
  try {
    const parsed = new URL(PROTOCOL_RE.test(url) ? url : `https://${url}`);
    return `${parsed.origin}/favicon.ico`;
  } catch {
    return undefined;
  }
}

function PublicLinkFavicon({ url }: { readonly url: string | undefined }) {
  const [status, setStatus] = useState<"failed" | "loaded" | "loading">("loading");

  if (!url || status === "failed") return null;

  return (
    <img
      alt=""
      className={cn(
        "size-dimension-4 shrink-0 rounded-control-small",
        status !== "loaded" && "hidden",
      )}
      onError={() => setStatus("failed")}
      onLoad={() => setStatus("loaded")}
      referrerPolicy="no-referrer"
      src={url}
    />
  );
}

function PublicLinkMention({ label, url }: { readonly label: string; readonly url: string }) {
  const hostname = linkHostname(url);
  const iconUrl = faviconUrl(url);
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
            <PublicLinkFavicon url={iconUrl} />
            <span className="min-w-0 truncate" data-public-cv-link-label="">
              {hostname}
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
      className="gap-y-dimension-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-dimension-8"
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
