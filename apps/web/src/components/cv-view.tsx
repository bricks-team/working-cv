import { PencilIcon } from "@working-cv/icon";
import { Badge, Chip, cn, EmptyState, IconButton } from "@working-cv/design-system";
import { useId } from "react";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import { formatCvDateRange } from "~/lib/cv-date";
import { sanitizeUrl, withUniqueKey } from "~/lib/utils";
import { m } from "~/paraglide/messages";

const PROTOCOL_RE = /^https?:\/\//;

export type CvSection = "profile" | "positions" | "projects";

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
  editable?: boolean;
  onEditSection?: (section: CvSection) => void;
  positions: PositionData[];
  profile: ProfileData | null;
  projects: ProjectData[];
  username: string;
}

export function CvView({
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
  const hasProjects = projects.length > 0;
  const showPositions = hasPositions || editable;
  const showProjects = hasProjects || editable;

  return (
    <div className={cn("mx-auto flex w-full max-w-3xl min-w-0 flex-col")}>
      <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-14 px-6 py-16 sm:px-8 sm:py-20">
        <section
          aria-labelledby={profileHeadingId}
          className="relative mx-auto flex w-full max-w-prose min-w-0 flex-col items-center text-center"
        >
          {editable ? (
            <div className="absolute -top-2 -right-2">
              <EditButton label={m.cv_edit_profile()} onClick={() => onEditSection?.("profile")} />
            </div>
          ) : null}
          <h1
            className="w-full max-w-full break-words text-balance font-semibold text-2xl text-text-primary leading-[1.25]"
            id={profileHeadingId}
          >
            {profile?.displayName ?? username}
          </h1>
          {profile?.headline ? (
            <p className="mt-2 w-full max-w-[50ch] text-pretty break-words text-sm text-text-secondary leading-relaxed">
              {profile.headline}
            </p>
          ) : null}
          {profile?.bio ? (
            <p className="mt-4 w-full max-w-[65ch] text-pretty break-words text-sm text-text-secondary leading-relaxed">
              {profile.bio}
            </p>
          ) : null}

          <div className="mt-5 flex w-full max-w-prose flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-text-secondary leading-relaxed">
            {profile?.location ? (
              <span className="min-w-0 max-w-full break-words">{profile.location}</span>
            ) : null}
            {profile?.website ? (
              <a
                aria-label={`${m.cv_website()}: ${websiteLabel}`}
                className="min-w-0 max-w-full break-words text-text-secondary underline decoration-text-secondary underline-offset-3 [overflow-wrap:anywhere] transition-colors duration-fast ease-easing-standard hover:text-text-primary hover:decoration-text-primary motion-reduce:transition-none"
                href={sanitizeUrl(profile.website)}
                rel="noopener noreferrer"
                target="_blank"
              >
                {websiteLabel}
              </a>
            ) : null}
          </div>

          {links.length > 0 ? (
            <div className="mt-5 flex w-full flex-wrap justify-center gap-2">
              {links.map((link) => (
                <Chip.Button
                  className="max-w-[min(18rem,calc(100vw-4rem))]"
                  nativeButton={false}
                  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Base UI assigns role="button" in non-native mode; this rendered anchor must remain a link.
                  role="link"
                  key={link.url}
                  render={
                    <a
                      aria-label={link.label}
                      href={sanitizeUrl(link.url)}
                      rel="noopener noreferrer"
                      target="_blank"
                    />
                  }
                >
                  <Chip.Label className="truncate" title={link.label}>
                    {link.label}
                  </Chip.Label>
                </Chip.Button>
              ))}
            </div>
          ) : null}

          {skills.length > 0 ? (
            <div className="mt-5 flex w-full flex-wrap justify-center gap-1.5">
              {skills.map((skill) => (
                <Badge
                  className="min-w-0 max-w-full break-words [overflow-wrap:anywhere]"
                  key={skill}
                  size="small"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          ) : null}
        </section>

        <div className="min-w-0">
          <div className="flex flex-col gap-14">
            {showPositions ? (
              <section>
                <div className="mb-5 flex items-center justify-between gap-3 border-border-strong border-b pb-2">
                  <h2 className="font-semibold text-sm text-text-primary tracking-tight">
                    {m.cv_experience()}
                  </h2>
                  {editable ? (
                    <EditButton
                      label={m.cv_manage_experience()}
                      onClick={() => onEditSection?.("positions")}
                    />
                  ) : null}
                </div>
                {hasPositions ? (
                  <div className="flex flex-col gap-7">
                    {positions.map((pos) => (
                      <article
                        className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-8"
                        key={pos.id}
                      >
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-text-secondary text-xs leading-5 sm:block">
                          <p className="tabular-nums">
                            {`${pos.startDate} - ${pos.endDate ?? m.cv_present()}`}
                          </p>
                          {pos.location ? <p>{pos.location}</p> : null}
                        </div>
                        <div className="min-w-0">
                          <p className="break-words font-medium text-text-primary leading-snug">
                            {`${pos.role} · ${pos.company}`}
                          </p>
                          {pos.summary ? (
                            <p className="mt-2 max-w-[65ch] break-words text-sm text-text-primary leading-relaxed">
                              {pos.summary}
                            </p>
                          ) : null}
                          {pos.highlights && pos.highlights.length > 0 ? (
                            <ul className="mt-3 flex list-outside list-disc flex-col gap-1 pl-4 text-sm text-text-secondary leading-relaxed marker:text-text-secondary">
                              {withUniqueKey(pos.highlights).map(({ key, value }) => (
                                <li key={key}>{value}</li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    className="items-center text-center"
                    title={m.cv_empty_experience()}
                  />
                )}
              </section>
            ) : null}

            {showProjects ? (
              <section>
                <div className="mb-5 flex items-center justify-between gap-3 border-border-strong border-b pb-2">
                  <h2 className="font-semibold text-sm text-text-primary tracking-tight">
                    {m.cv_projects()}
                  </h2>
                  {editable ? (
                    <EditButton
                      label={m.cv_manage_projects()}
                      onClick={() => onEditSection?.("projects")}
                    />
                  ) : null}
                </div>
                {hasProjects ? (
                  <div className="flex flex-col gap-6">
                    {projects.map((proj) => (
                      <article
                        className="grid gap-2 border-border border-b pb-6 last:border-b-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-8"
                        key={proj.id}
                      >
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-text-secondary text-xs leading-5 sm:block">
                          {formatCvDateRange(proj, m.cv_present(), proj.period) ? (
                            <p className="tabular-nums">
                              {formatCvDateRange(proj, m.cv_present(), proj.period)}
                            </p>
                          ) : null}
                          {proj.kind ? <p>{proj.kind}</p> : null}
                          {proj.url ? (
                            <a
                              className="underline decoration-text-secondary underline-offset-3 transition-colors duration-fast ease-easing-standard hover:text-text-primary hover:decoration-text-primary motion-reduce:transition-none"
                              href={sanitizeUrl(proj.url)}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              {m.cv_link()}
                            </a>
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="break-words font-medium text-text-primary leading-snug">
                            {proj.title}
                          </p>
                          {proj.description ? (
                            <p className="mt-2 break-words text-sm text-text-primary leading-relaxed">
                              {proj.description}
                            </p>
                          ) : null}
                          {proj.tags && proj.tags.length > 0 ? (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {proj.tags.map((tag) => (
                                <Badge
                                  className="min-w-0 max-w-full break-words [overflow-wrap:anywhere]"
                                  key={tag}
                                  size="small"
                                >
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState className="items-center text-center" title={m.cv_empty_projects()} />
                )}
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
