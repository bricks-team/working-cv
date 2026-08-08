import { PencilIcon } from "@working-cv/icon";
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
import { useId, type ReactNode } from "react";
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
  const websiteLabel = profile?.website?.replace(PROTOCOL_RE, "");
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
        "mx-auto w-full max-w-4xl min-w-0 gap-12 px-dimension-4 py-dimension-10 sm:gap-20 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24",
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
          <p className="mt-dimension-4 w-full text-pretty break-words text-sm text-text-primary leading-relaxed sm:mt-dimension-5 sm:text-base">
            {profile.bio}
          </p>
        ) : null}

        {profile?.location || profile?.website ? (
          <Flex
            align="baseline"
            className="mt-dimension-4 w-full gap-x-dimension-2 gap-y-dimension-1 text-sm text-text-secondary leading-relaxed sm:mt-dimension-5"
            data-public-cv-profile-metadata=""
            justify="start"
            wrap="wrap"
          >
            {profile.location ? (
              <span className="min-w-0 max-w-full break-words">{profile.location}</span>
            ) : null}
            {profile.website ? (
              <span className="inline-flex min-w-0 max-w-full items-baseline gap-dimension-2">
                {profile.location ? (
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-text-tertiary"
                    data-public-cv-metadata-separator=""
                  >
                    ·
                  </span>
                ) : null}
                <a
                  aria-label={`${m.cv_website()}: ${websiteLabel}`}
                  className="min-w-0 max-w-full break-words text-text-secondary underline decoration-text-secondary underline-offset-3 [overflow-wrap:anywhere] transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                  href={sanitizeUrl(profile.website)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {websiteLabel}
                </a>
              </span>
            ) : null}
          </Flex>
        ) : null}

        {links.length > 0 ? (
          <Flex
            className="mt-dimension-3 w-full gap-x-dimension-4 gap-y-dimension-1"
            justify="start"
            wrap="wrap"
          >
            {links.map((link) => (
              <a
                aria-label={link.label}
                className="inline-flex min-h-11 max-w-[min(18rem,calc(100vw-3rem))] items-center text-sm text-text-secondary underline decoration-text-secondary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                href={sanitizeUrl(link.url)}
                key={link.url}
                rel="noopener noreferrer"
                target="_blank"
                title={link.label}
              >
                <span className="truncate">{link.label}</span>
              </a>
            ))}
          </Flex>
        ) : null}

        {skills.length > 0 ? (
          <Flex className="mt-dimension-4 w-full" gap="x1.5" justify="start" wrap="wrap">
            {skills.map((skill) => {
              const label = getSkillLabel(skill, locale);
              return (
                <Badge key={skill} title={label}>
                  {label}
                </Badge>
              );
            })}
          </Flex>
        ) : null}
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-12 sm:gap-20">
          {showPositions ? (
            <CvEntriesSection
              editLabel={m.cv_manage_experience()}
              editable={editable}
              emptyLabel={m.cv_empty_experience()}
              hasItems={hasPositions}
              onEdit={() => onEditSection?.("positions")}
              title={m.cv_experience()}
            >
              {positions.map((position) => (
                <CvEntry
                  key={position.id}
                  metadata={formatCvDateRange(position, m.cv_present())}
                  secondaryMetadata={position.location}
                >
                  <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                    {position.company}
                  </h3>
                  <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
                    {position.role}
                  </p>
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
  title,
}: {
  readonly children: ReactNode;
  readonly editable: boolean;
  readonly editLabel: string;
  readonly emptyLabel: string;
  readonly hasItems: boolean;
  readonly onEdit: () => void;
  readonly title: string;
}) {
  return (
    <section>
      <HStack
        align="center"
        className="mb-dimension-5 border-border border-b pb-dimension-3 sm:mb-dimension-7"
        gap="x3"
        justify="between"
      >
        <h2 className="font-semibold text-sm text-text-primary tracking-tight">{title}</h2>
        {editable ? <EditButton label={editLabel} onClick={onEdit} /> : null}
      </HStack>
      {hasItems ? (
        <VStack className="gap-7 sm:gap-9">{children}</VStack>
      ) : (
        <EmptyState className="items-center text-center" title={emptyLabel} />
      )}
    </section>
  );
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
