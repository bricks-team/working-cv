import { ExternalLinkFilledIcon, PencilIcon } from "@working-cv/icon";
import {
  Avatar,
  Badge,
  Box,
  cn,
  EmptyState,
  Flex,
  Grid,
  HStack,
  IconButton,
  VStack,
} from "@working-cv/design-system";
import { useId, type CSSProperties, type ReactNode } from "react";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import { formatCvDateRange } from "~/lib/cv-date";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";
import { ResumeMarkdown } from "~/components/resume-markdown";
import { getSkillLabel } from "~/i18n/constants";
import { getLocale } from "~/paraglide/runtime";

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
        "mx-auto w-full max-w-4xl min-w-0 gap-10 px-dimension-4 py-dimension-10 sm:gap-16 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24",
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
        {avatarUrl ? (
          <Avatar
            className="mb-dimension-4 size-dimension-14 ring-1 ring-stroke-neutral-muted sm:mb-dimension-5 sm:size-dimension-16"
            size="40"
          >
            <Avatar.Image alt="" src={avatarUrl} />
            <Avatar.Fallback>
              {(profile?.displayName ?? username).charAt(0).toUpperCase()}
            </Avatar.Fallback>
          </Avatar>
        ) : null}
        <h1
          className="w-full max-w-full break-words text-balance font-semibold text-2xl text-text-primary leading-[1.2] tracking-tight sm:text-4xl"
          id={profileHeadingId}
        >
          {profile?.displayName ?? username}
        </h1>
        {profile?.headline ? (
          <p className="mt-dimension-2 w-full text-pretty break-words text-sm text-text-secondary leading-relaxed sm:mt-dimension-3 sm:text-base">
            {profile.headline}
          </p>
        ) : null}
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
              <span className="min-w-0 max-w-full break-words">{profile.location}</span>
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
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-10 sm:gap-14">
          {links.length > 0 ? (
            <CvContentSection title={m.cv_links()}>
              <VStack gap="x1">
                {withUniqueKey(links, (link) => `${link.label}:${link.url}`).map(
                  ({ key, value: link }) => (
                    <a
                      className="group/link flex min-h-11 min-w-0 items-center gap-dimension-2 rounded-control px-dimension-2 text-sm text-text-primary outline-none transition-[background-color,color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:bg-background-neutral-weak-hover focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none"
                      data-public-cv-link=""
                      href={sanitizeUrl(link.url)}
                      key={key}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <span className="max-w-40 shrink-0 truncate font-medium">{link.label}</span>
                      <span className="min-w-0 truncate text-text-tertiary">
                        {formatLinkLabel(link.url)}
                      </span>
                      <ExternalLinkFilledIcon
                        aria-hidden="true"
                        className="size-component-icon-small shrink-0 text-text-tertiary transition-transform duration-fast ease-easing-standard [@media(hover:hover)]:group-hover/link:-translate-y-px [@media(hover:hover)]:group-hover/link:translate-x-px motion-reduce:transition-none"
                      />
                    </a>
                  ),
                )}
              </VStack>
            </CvContentSection>
          ) : null}

          {skills.length > 0 ? (
            <CvContentSection title={m.cv_skills()}>
              <Flex gap="x1.5" justify="start" wrap="wrap">
                {skills.map((skill) => {
                  const label = getSkillLabel(skill, locale);
                  return (
                    <Badge key={skill} title={label}>
                      {label}
                    </Badge>
                  );
                })}
              </Flex>
            </CvContentSection>
          ) : null}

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
                  metadata={formatCvDateRange(position, m.cv_present())}
                  secondaryMetadata={position.location}
                >
                  <Flex align="baseline" data-public-cv-entry-heading="" gap="x2" wrap="wrap">
                    <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                      {position.company}
                    </h3>
                    <span aria-hidden="true" className="text-text-tertiary text-xs">
                      ·
                    </span>
                    <p className="break-words text-sm text-text-secondary leading-relaxed">
                      {position.role}
                    </p>
                  </Flex>
                  {position.summary ? (
                    <ResumeMarkdown className="mt-2">{position.summary}</ResumeMarkdown>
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
                  metadata={formatCvDateRange(education, m.cv_present())}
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
                    <ResumeMarkdown className="mt-2">{education.description}</ResumeMarkdown>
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
                  metadata={formatCvDateRange(project, m.cv_present())}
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
  hasItems,
  onEdit,
  summary,
  title,
}: {
  readonly children: ReactNode;
  readonly editable: boolean;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly hasItems: boolean;
  readonly onEdit: () => void;
  readonly summary?: ReactNode;
  readonly title: string;
}) {
  return (
    <section>
      <CvSectionHeader
        action={editable ? <EditButton label={editLabel} onClick={onEdit} /> : null}
        title={title}
      />
      {summary ? <Box className="mb-7 sm:mb-9">{summary}</Box> : null}
      {hasItems ? (
        <VStack className="gap-7 sm:gap-9">{children}</VStack>
      ) : (
        <EmptyState className="items-center text-center" title={emptyLabel} />
      )}
    </section>
  );
}

const timelineToneClassNames = [
  "bg-foreground-neutral",
  "bg-foreground-muted",
  "bg-stroke-strong",
] as const;

interface TimelinePosition extends PositionData {
  readonly endMonth: number;
  readonly startMonth: number;
}

function ExperienceTimeline({ positions }: { readonly positions: PositionData[] }) {
  const currentDate = new Date();
  const currentMonth = currentDate.getUTCFullYear() * 12 + currentDate.getUTCMonth();
  const timelinePositions = positions.flatMap((position) => {
    const startMonth = parseTimelineMonth(position.startDate);
    if (startMonth === null) return [];
    return [
      {
        ...position,
        endMonth: parseTimelineMonth(position.endDate) ?? currentMonth,
        startMonth,
      },
    ];
  });

  if (timelinePositions.length === 0) return null;

  const firstMonth = Math.min(...timelinePositions.map(({ startMonth }) => startMonth));
  const lastMonth = Math.max(...timelinePositions.map(({ endMonth }) => endMonth));
  const firstYear = Math.floor(firstMonth / 12);
  const lastYear = Math.floor(lastMonth / 12);
  const rangeStart = firstYear * 12;
  const rangeEnd = lastYear * 12 + 11;
  const monthCount = rangeEnd - rangeStart + 1;
  const ticks = createTimelineTicks(firstYear, lastYear);

  return (
    <VStack
      aria-label={m.cv_experience_timeline()}
      as="figure"
      className="min-w-0"
      data-experience-timeline=""
      gap="x3"
    >
      <Box className="relative h-4 text-caption text-text-tertiary tabular-nums">
        {ticks.map((year) => (
          <span
            className="absolute top-0 -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            key={year}
            style={{ left: `${timelineTickOffset(year, firstYear, lastYear)}%` }}
          >
            {year}
          </span>
        ))}
      </Box>
      <VStack
        className="relative overflow-hidden rounded-control bg-background-neutral-weak px-dimension-2 py-dimension-2-5"
        gap="x2"
      >
        {ticks.map((year) => (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 border-stroke-neutral-weak border-l"
            key={year}
            style={{ left: `${timelineTickOffset(year, firstYear, lastYear)}%` }}
          />
        ))}
        {timelinePositions.map((position, index) => {
          const toneClassName = timelineToneClassNames[index % timelineToneClassNames.length];
          return (
            <Box className="relative h-1.5" key={position.id}>
              <span
                aria-hidden="true"
                className={cn("absolute inset-y-0 min-w-1 rounded-pill", toneClassName)}
                style={timelineBarStyle(position, rangeStart, monthCount)}
              />
            </Box>
          );
        })}
      </VStack>
      <VStack as="figcaption" gap="x1.5">
        {timelinePositions.map((position, index) => {
          const toneClassName = timelineToneClassNames[index % timelineToneClassNames.length];
          return (
            <Flex align="baseline" gap="x2" key={position.id} wrap="wrap">
              <span
                aria-hidden="true"
                className={cn("size-1.5 shrink-0 rounded-pill", toneClassName)}
              />
              <span className="min-w-0 break-words text-sm text-text-primary">
                <span className="font-medium">{position.company}</span>
                <span aria-hidden="true" className="mx-dimension-1-5 text-text-tertiary">
                  ·
                </span>
                <span className="text-text-secondary">{position.role}</span>
              </span>
              <span className="text-caption text-text-tertiary tabular-nums">
                {formatCvDateRange(position, m.cv_present())}
              </span>
            </Flex>
          );
        })}
      </VStack>
    </VStack>
  );
}

function parseTimelineMonth(value?: string | null) {
  if (!value) return null;
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2] ?? "1");
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;
  return year * 12 + month - 1;
}

function createTimelineTicks(firstYear: number, lastYear: number) {
  if (firstYear === lastYear) return [firstYear];
  const step = Math.max(1, Math.ceil((lastYear - firstYear) / 4));
  const ticks = Array.from(
    { length: Math.floor((lastYear - firstYear) / step) + 1 },
    (_, index) => firstYear + index * step,
  );
  if (ticks.at(-1) !== lastYear) ticks.push(lastYear);
  return ticks;
}

function timelineTickOffset(year: number, firstYear: number, lastYear: number) {
  if (firstYear === lastYear) return 0;
  return ((year - firstYear) / (lastYear - firstYear)) * 100;
}

function timelineOffset(month: number, rangeStart: number, monthCount: number) {
  return ((month - rangeStart) / monthCount) * 100;
}

function timelineBarStyle(
  position: TimelinePosition,
  rangeStart: number,
  monthCount: number,
): CSSProperties {
  const start = Math.max(position.startMonth, rangeStart);
  const end = Math.max(start, position.endMonth);
  return {
    left: `${timelineOffset(start, rangeStart, monthCount)}%`,
    width: `${((end - start + 1) / monthCount) * 100}%`,
  };
}

function CvContentSection({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: string;
}) {
  return (
    <section>
      <CvSectionHeader title={title} />
      {children}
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

function CvEntry({
  children,
  metadata,
  secondaryMetadata,
}: {
  readonly children: ReactNode;
  readonly metadata?: string | null;
  readonly secondaryMetadata?: string | null;
}) {
  return (
    <Grid
      as="article"
      className="sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-dimension-10"
      data-public-cv-entry=""
      gap="x1.5"
    >
      <Box className="flex min-w-0 flex-wrap items-baseline gap-x-dimension-2 text-text-secondary text-xs leading-5 sm:block">
        {metadata ? <span className="tabular-nums">{metadata}</span> : null}
        {metadata && secondaryMetadata ? (
          <span aria-hidden="true" className="text-text-tertiary sm:hidden">
            ·
          </span>
        ) : null}
        {secondaryMetadata ? (
          <span className="min-w-0 break-words sm:block">{secondaryMetadata}</span>
        ) : null}
      </Box>
      <Box className="min-w-0">{children}</Box>
    </Grid>
  );
}
