import { Box, Button, Callout, VStack } from "@working-cv/design-system";
import { useCallback, useRef, useState, type ReactNode } from "react";
import type { ProfileImportDraft } from "~/lib/profile-import";
import { m } from "~/paraglide/messages";
import { EmploymentTypeSelect } from "./employment-type-select";
import { ImportSelectionItem } from "./import-selection-item";
import { ProfileImportDialog, type ProfileImportProps } from "./profile-import-dialog";

function selectionKey(section: string, index?: number) {
  return index == null ? section : `${section}:${index}`;
}

function createSelection(draft: ProfileImportDraft) {
  const selected = new Set<string>();
  if (draft.profile) selected.add("profile");
  draft.positions.forEach((_, index) => selected.add(selectionKey("position", index)));
  draft.educations.forEach((_, index) => selected.add(selectionKey("education", index)));
  draft.certifications.forEach((_, index) => selected.add(selectionKey("certification", index)));
  draft.projects.forEach((_, index) => selected.add(selectionKey("project", index)));
  return selected;
}

export function ResumeFileImport({ onImport }: ProfileImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<ProfileImportDraft | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleSelection = useCallback((key: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const parseFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setParsing(true);
    setError(null);
    try {
      const profileImport = await import("~/lib/profile-import");
      const nextDraft = await profileImport.parseResumeFile(file);
      setDraft(nextDraft);
      setSelected(createSelection(nextDraft));
    } catch (caught) {
      const code = caught instanceof Error && "code" in caught ? caught.code : "invalid_file";
      let message;
      if (code === "file_too_large") message = m.profile_form_resume_file_too_large();
      else if (code === "no_supported_data") message = m.profile_form_resume_file_unsupported();
      else message = m.profile_form_resume_file_invalid();
      setError(message);
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  return (
    <>
      <div
        className="flex flex-wrap items-center justify-between gap-dimension-3 max-sm:flex-col max-sm:items-start"
        data-dashboard-settings-row=""
      >
        <Box className="min-w-0 flex-1">
          <p className="text-label font-medium">{m.profile_form_resume_import_title()}</p>
          <p className="mt-dimension-1 text-body-small text-foreground-muted">
            {m.profile_form_resume_import_description()}
          </p>
        </Box>
        <Button
          disabled={!onImport || parsing || draft != null}
          loading={parsing}
          onClick={() => fileInputRef.current?.click()}
          type="button"
          variant="outline"
        >
          {m.profile_form_resume_import_action()}
        </Button>
      </div>
      <input
        ref={fileInputRef}
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        aria-hidden="true"
        className="sr-only"
        data-resume-file-input=""
        disabled={!onImport || parsing || draft != null}
        onChange={(event) => void parseFile(event.currentTarget.files?.[0])}
        tabIndex={-1}
        type="file"
      />
      {error ? (
        <Callout className="mt-dimension-3" tone="critical">
          {error}
        </Callout>
      ) : null}

      <ProfileImportDialog
        closeLabel={m.profile_form_resume_review_close()}
        description={m.profile_form_resume_review_description()}
        onClose={() => setDraft((current) => (current === draft ? null : current))}
        onSubmit={
          draft && onImport
            ? () =>
                onImport({
                  certifications: draft.certifications.filter((_, index) =>
                    selected.has(selectionKey("certification", index)),
                  ),
                  educations: draft.educations.filter((_, index) =>
                    selected.has(selectionKey("education", index)),
                  ),
                  positions: draft.positions.filter((_, index) =>
                    selected.has(selectionKey("position", index)),
                  ),
                  profile: selected.has("profile") ? draft.profile : null,
                  projects: draft.projects.filter((_, index) =>
                    selected.has(selectionKey("project", index)),
                  ),
                })
            : undefined
        }
        open={draft != null}
        selected={selected}
        title={m.profile_form_resume_review_title()}
      >
        {draft ? (
          <VStack gap="x5">
            {draft.warnings.skippedSections > 0 ? (
              <Callout tone="warning">
                {m.profile_form_resume_skipped_warning({
                  count: draft.warnings.skippedSections,
                })}
              </Callout>
            ) : null}
            {draft.profile ? (
              <ImportGroup title={m.profile_form_import_profile_section()}>
                <ImportSelectionItem
                  checked={selected.has("profile")}
                  description={
                    draft.profile.bio ||
                    [draft.profile.headline, draft.profile.contactLocation]
                      .filter(Boolean)
                      .join(" · ")
                  }
                  label={draft.profile.displayName || m.profile_form_import_profile_section()}
                  onCheckedChange={(checked) => toggleSelection("profile", checked)}
                />
              </ImportGroup>
            ) : null}
            {draft.positions.length ? (
              <ImportGroup title={m.profile_form_import_positions_section()}>
                {draft.positions.map((position, index) => {
                  const key = selectionKey("position", index);
                  return (
                    <Box key={key}>
                      <ImportSelectionItem
                        checked={selected.has(key)}
                        description={[position.company, position.startDate, position.endDate]
                          .filter(Boolean)
                          .join(" · ")}
                        label={position.role}
                        onCheckedChange={(checked) => toggleSelection(key, checked)}
                      />
                      {position.description ? (
                        <p className="mb-dimension-2 ml-dimension-8 text-body-small whitespace-pre-wrap wrap-anywhere">
                          {position.description}
                        </p>
                      ) : null}
                      <EmploymentTypeSelect
                        aria-label={`${m.position_form_employment_type()} ${index + 1} · ${position.company} · ${position.role}`}
                        className="ml-dimension-8 w-[calc(100%-var(--dimension-8))]"
                        disabled={!selected.has(key)}
                        onValueChange={(value) =>
                          setDraft(
                            (current) =>
                              current && {
                                ...current,
                                positions: current.positions.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, employmentType: value } : item,
                                ),
                              },
                          )
                        }
                        size="small"
                        value={position.employmentType}
                      />
                    </Box>
                  );
                })}
              </ImportGroup>
            ) : null}
            <SimpleImportGroups
              draft={draft}
              selected={selected}
              toggleSelection={toggleSelection}
            />
          </VStack>
        ) : null}
      </ProfileImportDialog>
    </>
  );
}

function ImportGroup({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: string;
}) {
  return (
    <Box>
      <p className="mb-dimension-2 text-label font-semibold">{title}</p>
      <VStack gap="x2">{children}</VStack>
    </Box>
  );
}

function SimpleImportGroups({
  draft,
  selected,
  toggleSelection,
}: {
  readonly draft: ProfileImportDraft;
  readonly selected: ReadonlySet<string>;
  readonly toggleSelection: (key: string, checked: boolean) => void;
}) {
  return (
    <>
      {draft.educations.length ? (
        <ImportGroup title={m.profile_form_import_educations_section()}>
          {draft.educations.map((item, index) => {
            const key = selectionKey("education", index);
            return (
              <ImportSelectionItem
                checked={selected.has(key)}
                description={item.degree}
                key={key}
                label={item.institution}
                onCheckedChange={(checked) => toggleSelection(key, checked)}
              />
            );
          })}
        </ImportGroup>
      ) : null}
      {draft.certifications.length ? (
        <ImportGroup title={m.profile_form_import_certifications_section()}>
          {draft.certifications.map((item, index) => {
            const key = selectionKey("certification", index);
            return (
              <ImportSelectionItem
                checked={selected.has(key)}
                description={item.issuer}
                key={key}
                label={item.name}
                onCheckedChange={(checked) => toggleSelection(key, checked)}
              />
            );
          })}
        </ImportGroup>
      ) : null}
      {draft.projects.length ? (
        <ImportGroup title={m.profile_form_import_projects_section()}>
          {draft.projects.map((item, index) => {
            const key = selectionKey("project", index);
            return (
              <ImportSelectionItem
                checked={selected.has(key)}
                description={item.description}
                key={key}
                label={item.title}
                onCheckedChange={(checked) => toggleSelection(key, checked)}
              />
            );
          })}
        </ImportGroup>
      ) : null}
    </>
  );
}
