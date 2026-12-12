import {
  resolveCvSectionLayout,
  type CvSectionId,
  type CvPaper,
  type CvAward,
  type CvCertification,
  type CvEducation,
  type CvPosition,
  type CvProject,
} from "@working-cv/cv-document";
import { Box, Button, Checkbox, Dialog, RadioGroup, VStack } from "@working-cv/design-system";
import { useState } from "react";
import { CvThemePreview } from "~/components/cv-theme-preview";
import { cvPdfBackgrounds, type CvPdfAppearance, type CvPdfBackground } from "~/lib/pdf-appearance";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import {
  createDefaultCvPdfExportSelection,
  type CvPdfExportSelection,
} from "~/lib/pdf-export-options";
import { m } from "~/paraglide/messages";

type SelectionIdsKey =
  | "paperIds"
  | "awardIds"
  | "certificationIds"
  | "educationIds"
  | "positionIds"
  | "projectIds";

interface PdfExportOptionsModalProps {
  readonly data: CvPdfData;
  readonly initialSelection?: CvPdfExportSelection;
  readonly onConfirm: (selection: CvPdfExportSelection) => Promise<boolean>;
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}

interface OptionItem {
  readonly description?: string | null;
  readonly id: string;
  readonly label: string;
}

function optionLabel(primary: string, secondary?: string | null) {
  return secondary ? `${primary} · ${secondary}` : primary;
}

function positionOptions(items: readonly CvPosition[]): OptionItem[] {
  return items.map((item) => ({
    description: item.location,
    id: item.id,
    label: optionLabel(item.company, item.role),
  }));
}

function educationOptions(items: readonly CvEducation[]): OptionItem[] {
  return items.map((item) => ({
    description:
      [
        item.degree,
        item.fieldOfStudy,
        item.doubleMajor ? `${m.education_form_double_major()}: ${item.doubleMajor}` : null,
      ]
        .filter(Boolean)
        .join(" · ") || item.location,
    id: item.id,
    label: item.institution,
  }));
}

function projectOptions(items: readonly CvProject[]): OptionItem[] {
  return items.map((item) => ({
    description: item.kind,
    id: item.id,
    label: item.title,
  }));
}

function certificationOptions(items: readonly CvCertification[]): OptionItem[] {
  return items.map((item) => ({
    description: item.issuer,
    id: item.id,
    label: item.name,
  }));
}
function paperOptions(items: readonly CvPaper[]): OptionItem[] {
  return items.map((item) => ({
    description: item.venue,
    id: item.id,
    label: item.title,
  }));
}

function awardOptions(items: readonly CvAward[]): OptionItem[] {
  return items.map((item) => ({
    description: item.issuer,
    id: item.id,
    label: item.title,
  }));
}

function AppearanceOptions({
  appearance,
  data,
  disabled,
  onChange,
}: {
  readonly appearance: CvPdfAppearance;
  readonly data: CvPdfData;
  readonly disabled: boolean;
  readonly onChange: (appearance: CvPdfAppearance) => void;
}) {
  const backgroundOptions: ReadonlyArray<{ label: string; value: CvPdfBackground }> = [
    { label: m.profile_form_export_pdf_background_white(), value: "white" },
    { label: m.profile_form_export_pdf_background_sand(), value: "sand" },
    { label: m.profile_form_export_pdf_background_mist(), value: "mist" },
    { label: m.profile_form_export_pdf_background_blush(), value: "blush" },
    { label: m.profile_form_export_pdf_background_lavender(), value: "lavender" },
  ];
  const theme = cvPdfBackgrounds[appearance.background];

  return (
    <fieldset className="@container min-w-0" disabled={disabled}>
      <legend className="text-label font-semibold text-foreground-neutral">
        {m.profile_form_export_pdf_appearance()}
      </legend>
      <p className="mt-dimension-1 text-body-small text-foreground-muted">
        {m.profile_form_export_pdf_appearance_description()}
      </p>
      <div className="mt-dimension-4">
        <RadioGroup.Root
          aria-label={m.profile_form_export_pdf_background()}
          className="grid grid-cols-1 gap-dimension-2 @min-[30rem]:grid-cols-5"
          disabled={disabled}
          onValueChange={(value) => onChange({ background: value as CvPdfBackground })}
          value={appearance.background}
        >
          {backgroundOptions.map((option) => {
            const optionTheme = cvPdfBackgrounds[option.value];
            return (
              <RadioGroup.Item
                className="relative min-w-0 rounded-container border border-stroke-neutral bg-background-layer p-dimension-2 transition-[background-color,border-color] duration-fast ease-easing-standard hover:bg-background-transparent-hover active:bg-background-transparent-pressed has-[:focus-visible]:outline has-[:focus-visible]:outline-focus-ring-color has-[:focus-visible]:outline-offset-focus-ring-width has-[[data-checked]]:border-border-brand has-[[data-checked]]:bg-background-brand-subtle motion-reduce:transition-none @min-[30rem]:[&>[role=radio]]:absolute @min-[30rem]:[&>[role=radio]]:end-dimension-2 @min-[30rem]:[&>[role=radio]]:bottom-dimension-2"
                key={option.value}
                label={
                  <span className="flex w-full min-w-0 items-center justify-between gap-dimension-2 @min-[30rem]:grid">
                    <span
                      aria-hidden="true"
                      className="order-last h-dimension-6 w-dimension-10 shrink-0 rounded-control-small border @min-[30rem]:hidden"
                      style={{
                        backgroundColor: optionTheme.backgroundColor,
                        borderColor: optionTheme.borderColor,
                      }}
                    />
                    <CvThemePreview
                      className="hidden @min-[30rem]:flex"
                      backgroundColor={optionTheme.backgroundColor}
                      borderColor={optionTheme.borderColor}
                      compact
                      label={option.label}
                      subtleSurfaceColor={optionTheme.tagBackgroundColor}
                    />
                    <span className="min-h-dimension-5 wrap-anywhere text-body-small @min-[30rem]:pe-dimension-7 @min-[30rem]:text-caption">
                      {option.label}
                    </span>
                  </span>
                }
                value={option.value}
              />
            );
          })}
        </RadioGroup.Root>
        <details
          className="mt-dimension-4 scroll-mb-dimension-5"
          onToggle={({ currentTarget }) => {
            if (currentTarget.open) {
              currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }
          }}
        >
          <summary className="mb-dimension-2 cursor-pointer select-none text-label font-medium">
            {m.profile_form_export_pdf_appearance_preview()}
          </summary>
          <CvThemePreview
            backgroundColor={theme.backgroundColor}
            borderColor={theme.borderColor}
            headline={data.profile?.headline ?? undefined}
            label={m.profile_form_export_pdf_appearance_preview()}
            name={data.profile?.displayName?.trim() || data.username}
            subtleSurfaceColor={theme.tagBackgroundColor}
          />
        </details>
      </div>
    </fieldset>
  );
}

function OptionGroup({
  disabled,
  items,
  onCheckedChange,
  selectedIds,
  title,
}: {
  readonly disabled: boolean;
  readonly items: readonly OptionItem[];
  readonly onCheckedChange: (id: string, checked: boolean) => void;
  readonly selectedIds: ReadonlySet<string>;
  readonly title: string;
}) {
  if (items.length === 0) return null;

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-dimension-1 text-label font-semibold text-foreground-neutral">
        {title}
      </legend>
      <VStack gap="x1">
        {items.map((item) => (
          <Checkbox
            checked={selectedIds.has(item.id)}
            className="min-h-dimension-11 w-full items-start rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
            disabled={disabled}
            key={item.id}
            label={
              <Box className="min-w-0 wrap-anywhere">
                <p className="text-label font-medium text-pretty break-keep">{item.label}</p>
                {item.description ? (
                  <p className="mt-dimension-0-5 line-clamp-2 text-body-small text-foreground-muted">
                    {item.description}
                  </p>
                ) : null}
              </Box>
            }
            onCheckedChange={(checked) => onCheckedChange(item.id, checked)}
          />
        ))}
      </VStack>
    </fieldset>
  );
}

export function PdfExportOptionsModal({
  data,
  initialSelection,
  onConfirm,
  onOpenChange,
  open,
}: PdfExportOptionsModalProps) {
  const [selection, setSelection] = useState(
    () => initialSelection ?? createDefaultCvPdfExportSelection(data),
  );
  const [exporting, setExporting] = useState(false);

  const updateItemSelection = (key: SelectionIdsKey, id: string, checked: boolean) => {
    setSelection((current) => {
      const ids = checked
        ? [...new Set([...(current[key] ?? []), id])]
        : (current[key] ?? []).filter((selectedId) => selectedId !== id);
      return { ...current, [key]: ids };
    });
  };

  const confirm = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      if (await onConfirm(selection)) onOpenChange(false);
    } finally {
      setExporting(false);
    }
  };

  const groups = {
    positions: {
      title: m.cv_experience(),
      items: positionOptions(data.positions),
      selectionKey: "positionIds",
    },
    educations: {
      title: m.cv_education(),
      items: educationOptions(data.educations),
      selectionKey: "educationIds",
    },
    projects: {
      title: m.cv_projects(),
      items: projectOptions(data.projects.filter((item) => item.section !== "openSource")),
      selectionKey: "projectIds",
    },
    openSource: {
      title: m.cv_open_source(),
      items: projectOptions(data.projects.filter((item) => item.section === "openSource")),
      selectionKey: "projectIds",
    },
    certifications: {
      title: m.cv_certifications(),
      items: certificationOptions(data.certifications),
      selectionKey: "certificationIds",
    },
    papers: {
      title: m.cv_papers(),
      items: paperOptions(data.papers ?? []),
      selectionKey: "paperIds",
    },
    awards: {
      title: m.cv_awards(),
      items: awardOptions(data.awards ?? []),
      selectionKey: "awardIds",
    },
  } satisfies Record<
    CvSectionId,
    { title: string; items: OptionItem[]; selectionKey: SelectionIdsKey }
  >;

  const visibleGroups = resolveCvSectionLayout(data.sectionLayout)
    .filter(({ enabled }) => enabled)
    .map(({ id }) => {
      const group = groups[id];
      return { ...group, id, selectedIds: new Set(selection[group.selectionKey]) };
    });
  const itemChecks = visibleGroups.flatMap(({ items, selectedIds }) =>
    items.map(({ id }) => selectedIds.has(id)),
  );
  if (data.avatarUrl) itemChecks.push(selection.includeAvatar);

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!exporting) onOpenChange(nextOpen);
      }}
      open={open}
    >
      <Dialog.Content size="large">
        <Dialog.Close aria-label={m.profile_form_export_pdf_options_close()} disabled={exporting} />
        <Dialog.Header>
          <Dialog.Title>{m.profile_form_export_pdf_options_title()}</Dialog.Title>
          <Dialog.Description className="break-keep wrap-anywhere">
            {itemChecks.length > 0 && (
              <span
                aria-live="polite"
                aria-atomic="true"
                className="block font-medium text-foreground-neutral tabular-nums"
              >
                {m.profile_form_export_pdf_options_count({
                  count: itemChecks.filter(Boolean).length,
                  total: itemChecks.length,
                })}
              </span>
            )}
            {m.profile_form_export_pdf_options_description()}
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x4">
            {data.avatarUrl ? (
              <fieldset disabled={exporting}>
                <legend className="mb-dimension-1 text-label font-semibold text-foreground-neutral">
                  {m.profile_form_avatar()}
                </legend>
                <Checkbox
                  checked={selection.includeAvatar}
                  className="min-h-dimension-11 w-full rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
                  disabled={exporting}
                  label={m.profile_form_export_pdf_options_profile_image()}
                  onCheckedChange={(checked) =>
                    setSelection((current) => ({ ...current, includeAvatar: checked }))
                  }
                />
              </fieldset>
            ) : null}
            {visibleGroups.map(({ id, title, items, selectionKey, selectedIds }) => (
              <OptionGroup
                disabled={exporting}
                items={items}
                key={id}
                onCheckedChange={(itemId, checked) =>
                  updateItemSelection(selectionKey, itemId, checked)
                }
                selectedIds={selectedIds}
                title={title}
              />
            ))}
            <AppearanceOptions
              appearance={selection.appearance}
              data={data}
              disabled={exporting}
              onChange={(appearance) => setSelection((current) => ({ ...current, appearance }))}
            />
          </VStack>
        </Dialog.Body>
        <Dialog.Footer>
          <Button
            disabled={exporting}
            onClick={() => onOpenChange(false)}
            type="button"
            variant="ghost"
          >
            {m.profile_form_export_pdf_options_cancel()}
          </Button>
          <Button loading={exporting} onClick={() => void confirm()} type="button">
            {m.profile_form_export_pdf_options_action()}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
