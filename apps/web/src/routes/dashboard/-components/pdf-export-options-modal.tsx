import type {
  CvPaper,
  CvAward,
  CvCertification,
  CvEducation,
  CvPosition,
  CvProject,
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
          className="grid grid-cols-2 gap-dimension-2 @min-[24rem]:grid-cols-3 @min-[36rem]:grid-cols-5"
          disabled={disabled}
          onValueChange={(value) => onChange({ background: value as CvPdfBackground })}
          value={appearance.background}
        >
          {backgroundOptions.map((option) => {
            const optionTheme = cvPdfBackgrounds[option.value];
            return (
              <RadioGroup.Item
                className="relative min-w-0 rounded-container border border-stroke-neutral bg-background-layer p-dimension-2 transition-[background-color,border-color] duration-fast ease-easing-standard hover:bg-background-transparent-hover active:bg-background-transparent-pressed has-[:focus-visible]:outline has-[:focus-visible]:outline-focus-ring-color has-[:focus-visible]:outline-offset-focus-ring-width has-[[data-checked]]:border-border-brand has-[[data-checked]]:bg-background-brand-subtle motion-reduce:transition-none [&>[role=radio]]:absolute [&>[role=radio]]:end-dimension-2 [&>[role=radio]]:bottom-dimension-2"
                key={option.value}
                label={
                  <span className="grid w-full min-w-0 gap-dimension-2">
                    <CvThemePreview
                      backgroundColor={optionTheme.backgroundColor}
                      borderColor={optionTheme.borderColor}
                      compact
                      label={option.label}
                      subtleSurfaceColor={optionTheme.tagBackgroundColor}
                    />
                    <span className="min-h-dimension-5 break-words pe-dimension-7 text-caption">
                      {option.label}
                    </span>
                  </span>
                }
                value={option.value}
              />
            );
          })}
        </RadioGroup.Root>
        <div className="mt-dimension-4">
          <CvThemePreview
            backgroundColor={theme.backgroundColor}
            borderColor={theme.borderColor}
            headline={data.profile?.headline ?? undefined}
            label={m.profile_form_export_pdf_appearance_preview()}
            name={data.profile?.displayName?.trim() || data.username}
            subtleSurfaceColor={theme.tagBackgroundColor}
          />
        </div>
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
  readonly selectedIds: readonly string[];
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
            checked={selectedIds.includes(item.id)}
            className="min-h-dimension-11 w-full items-start rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
            disabled={disabled}
            key={item.id}
            label={
              <Box className="min-w-0">
                <p className="text-label font-medium">{item.label}</p>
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
          <Dialog.Description>{m.profile_form_export_pdf_options_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x4">
            <AppearanceOptions
              appearance={selection.appearance}
              data={data}
              disabled={exporting}
              onChange={(appearance) => setSelection((current) => ({ ...current, appearance }))}
            />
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
            <OptionGroup
              disabled={exporting}
              items={positionOptions(data.positions)}
              onCheckedChange={(id, checked) => updateItemSelection("positionIds", id, checked)}
              selectedIds={selection.positionIds}
              title={m.cv_experience()}
            />
            <OptionGroup
              disabled={exporting}
              items={educationOptions(data.educations)}
              onCheckedChange={(id, checked) => updateItemSelection("educationIds", id, checked)}
              selectedIds={selection.educationIds}
              title={m.cv_education()}
            />
            <OptionGroup
              disabled={exporting}
              items={projectOptions(data.projects)}
              onCheckedChange={(id, checked) => updateItemSelection("projectIds", id, checked)}
              selectedIds={selection.projectIds}
              title={m.cv_projects()}
            />
            <OptionGroup
              disabled={exporting}
              items={certificationOptions(data.certifications)}
              onCheckedChange={(id, checked) =>
                updateItemSelection("certificationIds", id, checked)
              }
              selectedIds={selection.certificationIds}
              title={m.cv_certifications()}
            />{" "}
            <OptionGroup
              disabled={exporting}
              items={paperOptions(data.papers ?? [])}
              onCheckedChange={(id, checked) => updateItemSelection("paperIds", id, checked)}
              selectedIds={selection.paperIds ?? []}
              title={m.cv_papers()}
            />
            <OptionGroup
              disabled={exporting}
              items={awardOptions(data.awards ?? [])}
              onCheckedChange={(id, checked) => updateItemSelection("awardIds", id, checked)}
              selectedIds={selection.awardIds ?? []}
              title={m.cv_awards()}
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
