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
import { useId, type ReactNode } from "react";
import type {
  CertificationData,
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
import { getSkillLabel } from "~/i18n/constants";
import { getLocale } from "~/paraglide/runtime";
import { formatCvDuration } from "~/lib/i18n/cv-duration";

const PROTOCOL_RE = /^https?:\/\//;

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
  const locale = getLocale();

  const links = profile?.links ?? [];
  const skills = profile?.skills ?? [];
  const hasPositions = positions.length > 0;
  const hasEducations = educations.length > 0;
  const hasProjects = projects.length > 0;
  const hasCertifications = certifications.length > 0;
  const showPositions = hasPositions || editable;
  const showEducations = hasEducations || editable;
  const showProjects = hasProjects || editable;
  const showCertifications = hasCertifications || editable;
  return (
    <Flex
      className={cn(
        "mx-auto w-full max-w-4xl min-w-0 gap-10 px-global-gutter py-dimension-10 sm:gap-14 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24",
      )}
      data-public-cv=""
      direction="column"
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
        <HStack align="end" className="min-w-0" data-public-cv-identity="" gap="x3">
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
              <p className="mt-dimension-1 w-full text-pretty break-words text-sm text-text-secondary leading-relaxed sm:text-base">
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

        {profile?.location || profile?.website ? (
          <Flex
            align="baseline"
            className="mt-dimension-4 w-full text-sm text-text-secondary leading-relaxed sm:mt-dimension-5"
            data-public-cv-profile-metadata=""
            gap="x1.5"
            justify="start"
            wrap="wrap"
          >
            {profile.location ? (
              <span className="min-w-0 max-w-full break-words text-text-tertiary opacity-80">
                {profile.location}
              </span>
            ) : null}
            {profile.location && profile.website ? (
              <span aria-hidden="true" className="text-text-tertiary">
                ·
              </span>
            ) : null}
            {profile.website ? (
              <a
                className="min-w-0 max-w-full break-all text-text-secondary underline decoration-text-tertiary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary [@media(hover:hover)]:hover:decoration-text-primary focus-visible:rounded-control-small focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none"
                data-public-cv-website=""
                href={sanitizeUrl(profile.website)}
                rel="noopener noreferrer"
                target="_blank"
              >
                {formatLinkLabel(profile.website)}
              </a>
            ) : null}
          </Flex>
        ) : null}

        {links.length > 0 || skills.length > 0 ? (
          <VStack className="mt-dimension-3 w-full" data-public-cv-supporting-details="" gap="x2">
            {links.length > 0 ? (
              <Flex align="center" gap="x3" wrap="wrap">
                <h2 className="w-dimension-12 shrink-0 text-caption font-medium text-text-tertiary">
                  {m.cv_links()}
                </h2>
                <Tooltip.Provider delay={250}>
                  <Flex className="min-w-0 flex-1" gap="x1.5" wrap="wrap">
                    {withUniqueKey(links, (link) => `${link.label}:${link.url}`).map(
                      ({ key, value: link }) => (
                        <PublicLinkMention key={key} label={link.label} url={link.url} />
                      ),
                    )}
                  </Flex>
                </Tooltip.Provider>
              </Flex>
            ) : null}
            {skills.length > 0 ? (
              <Flex align="center" gap="x3" wrap="wrap">
                <h2 className="w-dimension-12 shrink-0 text-caption font-medium text-text-tertiary">
                  {m.cv_skills()}
                </h2>
                <Flex className="min-w-0 flex-1" gap="x1.5" justify="start" wrap="wrap">
                  {skills.map((skill) => {
                    const label = getSkillLabel(skill, locale);
                    return (
                      <Badge key={skill} title={label} variant="outline">
                        {label}
                      </Badge>
                    );
                  })}
                </Flex>
              </Flex>
            ) : null}
          </VStack>
        ) : null}
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-10 sm:gap-14">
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
                    className="flex min-w-0 flex-col items-start gap-dimension-0-5 sm:flex-row sm:items-baseline sm:gap-dimension-2"
                    data-public-cv-entry-heading=""
                  >
                    <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                      {position.company}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="hidden text-text-tertiary text-xs sm:inline"
                    >
                      ·
                    </span>
                    <p className="break-words text-sm text-text-secondary leading-relaxed">
                      {position.role}
                    </p>
                  </div>
                  {position.summary ? (
                    <ResumeMarkdown className="mt-2 text-text-secondary">
                      {position.summary}
                    </ResumeMarkdown>
                  ) : null}
                  {position.highlights && position.highlights.length > 0 ? (
                    <VStack
                      as="ul"
                      className="mt-3 list-outside list-disc pl-4 text-sm text-text-secondary leading-relaxed marker:text-text-secondary"
                      gap="x1"
                    >
                      {withUniqueKey(position.highlights).map(({ key, value }) => (
                        <li key={key}>{value}</li>
                      ))}
                    </VStack>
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
        <VStack className="gap-8 sm:gap-9">{children}</VStack>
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
      className="mb-dimension-4 border-stroke-neutral-muted border-b pb-dimension-2-5 sm:mb-dimension-6"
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
            {iconUrl ? (
              <img
                alt=""
                className="size-dimension-4 shrink-0 rounded-control-small"
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
                referrerPolicy="no-referrer"
                src={iconUrl}
              />
            ) : null}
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
  return (
    <Grid
      as="article"
      className="gap-y-dimension-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-dimension-8"
      data-public-cv-entry=""
    >
      <Box className="flex min-w-0 flex-wrap items-baseline gap-x-dimension-2 text-text-secondary text-xs leading-5 sm:block">
        {metadata ? <span className="tabular-nums sm:whitespace-nowrap">{metadata}</span> : null}
        {metadata && secondaryMetadata ? (
          <span aria-hidden="true" className="text-text-tertiary sm:hidden">
            ·
          </span>
        ) : null}
        {secondaryMetadata ? (
          <span className="min-w-0 break-words text-text-tertiary sm:block">
            {secondaryMetadata}
          </span>
        ) : null}
        {durationMetadata ? (
          <span className="w-full tabular-nums text-text-tertiary" data-public-cv-entry-duration="">
            ({durationMetadata})
          </span>
        ) : null}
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
