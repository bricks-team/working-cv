import {
  Badge,
  Box,
  Button,
  Callout,
  Checkbox,
  Dialog,
  Flex,
  Select,
  VStack,
} from "@working-cv/design-system";
import { LogoLinkedin, SelectorIcon } from "@working-cv/icon";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatEmploymentType } from "~/lib/employment-type";
import { authClient } from "~/lib/auth-client";
import {
  LinkedInArchiveError,
  parseLinkedInArchiveFiles,
  type LinkedInArchiveDraft,
  type LinkedInArchiveImport,
} from "~/lib/linkedin-archive";
import { employmentTypes, type EmploymentType } from "~/lib/types";
import { m } from "~/paraglide/messages";

type ConnectionState = "checking" | "connected" | "disconnected" | "error";

interface LinkedInProfileImportProps {
  readonly onImport?: (data: LinkedInArchiveImport) => Promise<boolean | void>;
}

function selectionKey(section: string, index?: number) {
  return index == null ? section : `${section}:${index}`;
}

function createSelection(draft: LinkedInArchiveDraft) {
  const selected = new Set<string>();
  if (draft.profile) selected.add(selectionKey("profile"));
  draft.positions.forEach((_, index) => selected.add(selectionKey("position", index)));
  draft.educations.forEach((_, index) => selected.add(selectionKey("education", index)));
  draft.certifications.forEach((_, index) => selected.add(selectionKey("certification", index)));
  draft.projects.forEach((_, index) => selected.add(selectionKey("project", index)));
  return selected;
}

function ArchiveItem({
  checked,
  description,
  label,
  onCheckedChange,
}: {
  readonly checked: boolean;
  readonly description?: string | null;
  readonly label: string;
  readonly onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox
      checked={checked}
      className="w-full items-start rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
      label={
        <Box className="min-w-0">
          <p className="text-label font-medium">{label}</p>
          {description ? (
            <p className="mt-dimension-0-5 text-body-small text-foreground-muted">{description}</p>
          ) : null}
        </Box>
      }
      onCheckedChange={onCheckedChange}
    />
  );
}

export function LinkedInProfileImport({ onImport }: LinkedInProfileImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("checking");
  const [connecting, setConnecting] = useState(false);
  const [draft, setDraft] = useState<LinkedInArchiveDraft | null>(null);
  const [positions, setPositions] = useState<LinkedInArchiveDraft["positions"]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void authClient
      .listAccounts()
      .then(({ data, error: accountError }) => {
        if (!active) return;
        if (accountError) {
          setConnectionState("error");
          return;
        }
        setConnectionState(
          data?.some((account) => account.providerId === "linkedin") ? "connected" : "disconnected",
        );
      })
      .catch(() => {
        if (active) setConnectionState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    const callbackURL = `${window.location.origin}/dashboard?section=settings`;
    try {
      const result = await authClient.linkSocial({
        callbackURL,
        errorCallbackURL: callbackURL,
        provider: "linkedin",
      });
      if (!result?.error) return;
    } catch {
      setConnecting(false);
    }
    setError(m.profile_form_linkedin_connection_error());
    setConnecting(false);
  }, []);

  const chooseArchive = useCallback(() => fileInputRef.current?.click(), []);

  const parseArchive = useCallback(async (files: FileList | null) => {
    if (!files?.length) return;
    setParsing(true);
    setError(null);
    try {
      const nextDraft = await parseLinkedInArchiveFiles(Array.from(files));
      setDraft(nextDraft);
      setPositions(nextDraft.positions);
      setSelected(createSelection(nextDraft));
    } catch (caught) {
      const code = caught instanceof LinkedInArchiveError ? caught.code : "invalid_archive";
      setError(
        code === "archive_too_large"
          ? m.profile_form_linkedin_archive_too_large()
          : code === "no_supported_data"
            ? m.profile_form_linkedin_archive_unsupported()
            : m.profile_form_linkedin_archive_invalid(),
      );
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  const toggleSelection = useCallback((key: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const importArchive = useCallback(async () => {
    if (!draft || !onImport) return;
    setImporting(true);
    try {
      const result = await onImport({
        certifications: draft.certifications.filter((_, index) =>
          selected.has(selectionKey("certification", index)),
        ),
        educations: draft.educations.filter((_, index) =>
          selected.has(selectionKey("education", index)),
        ),
        positions: positions.filter((_, index) => selected.has(selectionKey("position", index))),
        profile: selected.has(selectionKey("profile")) ? draft.profile : null,
        projects: draft.projects.filter((_, index) => selected.has(selectionKey("project", index))),
      });
      if (result !== false) setDraft(null);
    } finally {
      setImporting(false);
    }
  }, [draft, onImport, positions, selected]);

  const hasSelection = selected.size > 0;

  return (
    <>
      <Flex align="center" gap="x3" justify="between" wrap="wrap">
        <Flex align="center" className="min-w-0 flex-1" gap="x3">
          <span className="flex size-dimension-10 shrink-0 items-center justify-center rounded-container border border-stroke-neutral bg-background-layer">
            <LogoLinkedin aria-hidden="true" size={20} />
          </span>
          <Box className="min-w-0">
            <Flex align="center" gap="x2" wrap="wrap">
              <p className="text-label font-medium">{m.profile_form_linkedin_title()}</p>
              {connectionState === "connected" ? (
                <Badge tone="positive">{m.profile_form_linkedin_connected()}</Badge>
              ) : null}
            </Flex>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {connectionState === "connected"
                ? m.profile_form_linkedin_connected_description()
                : m.profile_form_linkedin_disconnected_description()}
            </p>
          </Box>
        </Flex>
        {connectionState === "connected" ? (
          <Button
            disabled={!onImport || parsing}
            loading={parsing}
            onClick={chooseArchive}
            type="button"
            variant="outline"
          >
            {m.profile_form_linkedin_import_action()}
          </Button>
        ) : (
          <Button
            disabled={connectionState === "checking" || connecting}
            loading={connectionState === "checking" || connecting}
            onClick={() => void connect()}
            type="button"
            variant="outline"
          >
            {m.profile_form_linkedin_connect_action()}
          </Button>
        )}
      </Flex>
      <input
        ref={fileInputRef}
        accept=".zip,.csv,application/zip,text/csv"
        aria-label={m.profile_form_linkedin_file_input()}
        className="sr-only"
        multiple
        onChange={(event) => void parseArchive(event.currentTarget.files)}
        type="file"
      />
      {connectionState === "error" || error ? (
        <Callout className="mt-dimension-3" tone="critical">
          {error ?? m.profile_form_linkedin_connection_error()}
        </Callout>
      ) : null}

      <Dialog.Root open={draft != null} onOpenChange={(open) => !open && setDraft(null)}>
        <Dialog.Content size="large">
          <Dialog.Header>
            <Dialog.Title>{m.profile_form_linkedin_review_title()}</Dialog.Title>
            <Dialog.Description>{m.profile_form_linkedin_review_description()}</Dialog.Description>
            <Dialog.Close aria-label={m.profile_form_linkedin_review_close()} />
          </Dialog.Header>
          <Dialog.Body>
            {draft ? (
              <VStack gap="x5">
                {draft.warnings.defaultedEmploymentTypes > 0 ? (
                  <Callout tone="warning">
                    {m.profile_form_linkedin_employment_type_warning({
                      count: draft.warnings.defaultedEmploymentTypes,
                    })}
                  </Callout>
                ) : null}
                {draft.warnings.skippedRows > 0 ? (
                  <Callout tone="warning">
                    {m.profile_form_linkedin_skipped_warning({
                      count: draft.warnings.skippedRows,
                    })}
                  </Callout>
                ) : null}
                {draft.profile ? (
                  <Box>
                    <p className="mb-dimension-2 text-label font-semibold">
                      {m.profile_form_linkedin_profile_section()}
                    </p>
                    <ArchiveItem
                      checked={selected.has(selectionKey("profile"))}
                      description={m.profile_form_linkedin_profile_fill_empty()}
                      label={draft.profile.displayName ?? m.profile_form_linkedin_profile_section()}
                      onCheckedChange={(checked) =>
                        toggleSelection(selectionKey("profile"), checked)
                      }
                    />
                  </Box>
                ) : null}
                {positions.length ? (
                  <Box>
                    <p className="mb-dimension-2 text-label font-semibold">
                      {m.profile_form_linkedin_positions_section()}
                    </p>
                    <VStack gap="x2">
                      {positions.map((position, index) => {
                        const key = selectionKey("position", index);
                        return (
                          <Box
                            className="rounded-container border border-border p-dimension-2"
                            key={key}
                          >
                            <ArchiveItem
                              checked={selected.has(key)}
                              description={[position.company, position.startDate, position.endDate]
                                .filter(Boolean)
                                .join(" · ")}
                              label={position.role}
                              onCheckedChange={(checked) => toggleSelection(key, checked)}
                            />
                            <Select.Root
                              disabled={!selected.has(key)}
                              onValueChange={(value) =>
                                setPositions((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, employmentType: value as EmploymentType }
                                      : item,
                                  ),
                                )
                              }
                              value={position.employmentType}
                            >
                              <Select.Trigger
                                aria-label={m.position_form_employment_type()}
                                className="ml-dimension-8 w-[calc(100%-var(--dimension-8))]"
                                size="small"
                              >
                                <Select.Value>
                                  {formatEmploymentType(position.employmentType)}
                                </Select.Value>
                                <Select.Icon>
                                  <SelectorIcon size={16} />
                                </Select.Icon>
                              </Select.Trigger>
                              <Select.Portal>
                                <Select.Positioner>
                                  <Select.Popup>
                                    <Select.List>
                                      {employmentTypes.map((employmentType) => (
                                        <Select.Item key={employmentType} value={employmentType}>
                                          {formatEmploymentType(employmentType)}
                                        </Select.Item>
                                      ))}
                                    </Select.List>
                                  </Select.Popup>
                                </Select.Positioner>
                              </Select.Portal>
                            </Select.Root>
                          </Box>
                        );
                      })}
                    </VStack>
                  </Box>
                ) : null}
                {draft.educations.length ? (
                  <Box>
                    <p className="mb-dimension-2 text-label font-semibold">
                      {m.profile_form_linkedin_educations_section()}
                    </p>
                    {draft.educations.map((education, index) => {
                      const key = selectionKey("education", index);
                      return (
                        <ArchiveItem
                          checked={selected.has(key)}
                          description={[education.degree, education.fieldOfStudy]
                            .filter(Boolean)
                            .join(" · ")}
                          key={key}
                          label={education.institution}
                          onCheckedChange={(checked) => toggleSelection(key, checked)}
                        />
                      );
                    })}
                  </Box>
                ) : null}
                {draft.certifications.length ? (
                  <Box>
                    <p className="mb-dimension-2 text-label font-semibold">
                      {m.profile_form_linkedin_certifications_section()}
                    </p>
                    {draft.certifications.map((certification, index) => {
                      const key = selectionKey("certification", index);
                      return (
                        <ArchiveItem
                          checked={selected.has(key)}
                          description={certification.issuer}
                          key={key}
                          label={certification.name}
                          onCheckedChange={(checked) => toggleSelection(key, checked)}
                        />
                      );
                    })}
                  </Box>
                ) : null}
                {draft.projects.length ? (
                  <Box>
                    <p className="mb-dimension-2 text-label font-semibold">
                      {m.profile_form_linkedin_projects_section()}
                    </p>
                    {draft.projects.map((project, index) => {
                      const key = selectionKey("project", index);
                      return (
                        <ArchiveItem
                          checked={selected.has(key)}
                          description={project.description}
                          key={key}
                          label={project.title}
                          onCheckedChange={(checked) => toggleSelection(key, checked)}
                        />
                      );
                    })}
                  </Box>
                ) : null}
              </VStack>
            ) : null}
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close render={<Button type="button" variant="ghost" />}>
              {m.profile_form_cancel()}
            </Dialog.Close>
            <Button
              disabled={!hasSelection || !onImport || importing}
              loading={importing}
              onClick={() => void importArchive()}
              type="button"
            >
              {m.profile_form_linkedin_import_confirm()}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
