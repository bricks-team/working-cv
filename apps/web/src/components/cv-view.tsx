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
        "mx-auto w-full max-w-4xl min-w-0 gap-16 px-dimension-6 py-dimension-14 sm:gap-20 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24",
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
            className="mb-dimension-5 size-dimension-16 ring-1 ring-stroke-neutral-muted"
            size="40"
          >
            <Avatar.Image alt="" src={avatarUrl} />
            <Avatar.Fallback>
              {(profile?.displayName ?? username).charAt(0).toUpperCase()}
            </Avatar.Fallback>
          </Avatar>
        ) : null}
        <h1
          className="w-full max-w-full break-words text-balance font-semibold text-3xl text-text-primary leading-[1.2] tracking-tight sm:text-4xl"
          id={profileHeadingId}
        >
          {profile?.displayName ?? username}
        </h1>
        {profile?.headline ? (
          <p className="mt-dimension-3 w-full text-pretty break-words text-base text-text-secondary leading-relaxed">
            {profile.headline}
          </p>
        ) : null}
        {profile?.bio ? (
          <p className="mt-dimension-5 w-full text-pretty break-words text-sm text-text-primary leading-relaxed sm:text-base">
            {profile.bio}
          </p>
        ) : null}

        {profile?.location || profile?.website ? (
          <Flex
            align="baseline"
            className="mt-dimension-5 w-full gap-x-dimension-2 gap-y-dimension-1 text-sm text-text-secondary leading-relaxed"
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
            {skills.map((skill) => (
              <Badge key={skill} title={skill}>
                {skill}
              </Badge>
            ))}
          </Flex>
        ) : null}
      </Flex>

      <Box className="min-w-0">
        <VStack className="gap-16 sm:gap-20">
          {showPositions ? (
            <section>
              <HStack align="center" className="mb-dimension-7" gap="x3" justify="between">
                <h2 className="font-medium text-sm text-text-secondary tracking-tight">
                  {m.cv_experience()}
                </h2>
                {editable ? (
                  <EditButton
                    label={m.cv_manage_experience()}
                    onClick={() => onEditSection?.("positions")}
                  />
                ) : null}
              </HStack>
              {hasPositions ? (
                <VStack gap="x9">
                  {positions.map((pos) => (
                    <Grid
                      as="article"
                      className="sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-dimension-10"
                      data-public-cv-entry=""
                      gap="x2"
                      key={pos.id}
                    >
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-text-secondary text-xs leading-5 sm:block">
                        <p className="tabular-nums">{formatCvDateRange(pos, m.cv_present())}</p>
                        {pos.location ? <p>{pos.location}</p> : null}
                      </div>
                      <Box className="min-w-0">
                        <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                          {pos.company}
                        </h3>
                        <p className="mt-dimension-0-5 break-words text-sm text-text-secondary leading-relaxed">
                          {pos.role}
                        </p>
                        {pos.summary ? (
                          <p className="mt-2 w-full break-words text-sm text-text-primary leading-relaxed">
                            {pos.summary}
                          </p>
                        ) : null}
                        {pos.highlights && pos.highlights.length > 0 ? (
                          <VStack
                            as="ul"
                            className="mt-3 list-outside list-disc pl-4 text-sm text-text-secondary leading-relaxed marker:text-text-secondary"
                            gap="x1"
                          >
                            {withUniqueKey(pos.highlights).map(({ key, value }) => (
                              <li key={key}>{value}</li>
                            ))}
                          </VStack>
                        ) : null}
                      </Box>
                    </Grid>
                  ))}
                </VStack>
              ) : (
                <EmptyState className="items-center text-center" title={m.cv_empty_experience()} />
              )}
            </section>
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
                    <p className="mt-2 break-words text-sm text-text-primary leading-relaxed">
                      {education.description}
                    </p>
                  ) : null}
                </CvEntry>
              ))}
            </CvEntriesSection>
          ) : null}

          {showProjects ? (
            <section>
              <HStack align="center" className="mb-dimension-7" gap="x3" justify="between">
                <h2 className="font-medium text-sm text-text-secondary tracking-tight">
                  {m.cv_projects()}
                </h2>
                {editable ? (
                  <EditButton
                    label={m.cv_manage_projects()}
                    onClick={() => onEditSection?.("projects")}
                  />
                ) : null}
              </HStack>
              {hasProjects ? (
                <VStack gap="x9">
                  {projects.map((proj) => (
                    <Grid
                      as="article"
                      className="sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-dimension-10"
                      data-public-cv-entry=""
                      gap="x2"
                      key={proj.id}
                    >
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-text-secondary text-xs leading-5 sm:block">
                        {formatCvDateRange(proj, m.cv_present()) ? (
                          <p className="tabular-nums">{formatCvDateRange(proj, m.cv_present())}</p>
                        ) : null}
                        {proj.kind ? <p>{proj.kind}</p> : null}
                      </div>
                      <Box className="min-w-0">
                        <h3 className="break-words font-medium text-base text-text-primary leading-snug">
                          {proj.url ? (
                            <a
                              className="underline decoration-text-secondary underline-offset-4 transition-[color,text-decoration-color] duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-secondary [@media(hover:hover)]:hover:decoration-text-primary motion-reduce:transition-none"
                              href={sanitizeUrl(proj.url)}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              {proj.title}
                            </a>
                          ) : (
                            proj.title
                          )}
                        </h3>
                        {proj.description ? (
                          <p className="mt-2 break-words text-sm text-text-primary leading-relaxed">
                            {proj.description}
                          </p>
                        ) : null}
                        {proj.tags && proj.tags.length > 0 ? (
                          <Flex className="mt-3" gap="x1.5" wrap="wrap">
                            {proj.tags.map((tag) => (
                              <Badge key={tag} title={tag}>
                                {tag}
                              </Badge>
                            ))}
                          </Flex>
                        ) : null}
                      </Box>
                    </Grid>
                  ))}
                </VStack>
              ) : (
                <EmptyState className="items-center text-center" title={m.cv_empty_projects()} />
              )}
            </section>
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
      <HStack align="center" className="mb-dimension-7" gap="x3" justify="between">
        <h2 className="font-medium text-sm text-text-secondary tracking-tight">{title}</h2>
        {editable ? <EditButton label={editLabel} onClick={onEdit} /> : null}
      </HStack>
      {hasItems ? (
        <VStack gap="x9">{children}</VStack>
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
      gap="x2"
    >
      <Box className="text-text-secondary text-xs leading-5">
        {metadata ? <p className="tabular-nums">{metadata}</p> : null}
        {secondaryMetadata ? <p>{secondaryMetadata}</p> : null}
      </Box>
      <Box className="min-w-0">{children}</Box>
    </Grid>
  );
}
