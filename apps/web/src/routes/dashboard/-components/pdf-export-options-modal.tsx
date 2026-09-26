import { Box, Button, Checkbox, Dialog, RadioGroup, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import {
  cvPdfBackgrounds,
  type CvPdfAppearance,
  type CvPdfBackground,
  type CvPdfDecoration,
} from "~/lib/pdf-appearance";
import type { CertificationData, EducationData, PositionData, ProjectData } from "~/lib/types";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import {
  createDefaultCvPdfExportSelection,
  type CvPdfExportSelection,
} from "~/lib/pdf-export-options";
import { m } from "~/paraglide/messages";

type SelectionIdsKey = "certificationIds" | "educationIds" | "positionIds" | "projectIds";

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

function positionOptions(items: readonly PositionData[]): OptionItem[] {
  return items.map((item) => ({
    description: item.location,
    id: item.id,
    label: optionLabel(item.company, item.role),
  }));
}

function educationOptions(items: readonly EducationData[]): OptionItem[] {
  return items.map((item) => ({
    description: [item.degree, item.fieldOfStudy].filter(Boolean).join(" · ") || item.location,
    id: item.id,
    label: item.institution,
  }));
}

function projectOptions(items: readonly ProjectData[]): OptionItem[] {
  return items.map((item) => ({
    description: item.kind,
    id: item.id,
    label: item.title,
  }));
}

function certificationOptions(items: readonly CertificationData[]): OptionItem[] {
  return items.map((item) => ({
    description: item.issuer,
    id: item.id,
    label: item.name,
  }));
}

function AppearancePreview({ appearance }: { readonly appearance: CvPdfAppearance }) {
  const theme = cvPdfBackgrounds[appearance.background];
  return (
    <figure
      className="relative h-32 overflow-hidden rounded-container border border-stroke-neutral p-dimension-4"
      style={{ backgroundColor: theme.backgroundColor }}
    >
      <figcaption className="sr-only">{m.profile_form_export_pdf_appearance_preview()}</figcaption>
      {appearance.decoration === "frame" ? (
        <span
          aria-hidden="true"
          className="absolute inset-dimension-2 rounded-control-small border"
          style={{ borderColor: theme.decorationColor }}
        />
      ) : null}
      {appearance.decoration === "dots" ? (
        <span
          aria-hidden="true"
          className="absolute top-dimension-3 right-dimension-3 grid grid-cols-3 gap-dimension-1"
        >
          {Array.from({ length: 9 }, (_, index) => (
            <span
              className="size-dimension-1 rounded-pill"
              key={index}
              style={{ backgroundColor: theme.decorationColor }}
            />
          ))}
        </span>
      ) : null}
      <span className="relative block h-dimension-3 w-2/5 rounded-pill bg-foreground-neutral" />
      <span
        className="relative mt-dimension-5 block h-px w-full"
        style={{ backgroundColor: theme.decorationColor }}
      />
      <span className="relative mt-dimension-3 block h-dimension-1 w-4/5 rounded-pill bg-foreground-muted opacity-55" />
      <span className="relative mt-dimension-2 block h-dimension-1 w-3/5 rounded-pill bg-foreground-muted opacity-35" />
    </figure>
  );
}

function AppearanceOptions({
  appearance,
  onChange,
}: {
  readonly appearance: CvPdfAppearance;
  readonly onChange: (appearance: CvPdfAppearance) => void;
}) {
  const backgroundOptions: ReadonlyArray<{ label: string; value: CvPdfBackground }> = [
    { label: m.profile_form_export_pdf_background_white(), value: "white" },
    { label: m.profile_form_export_pdf_background_sand(), value: "sand" },
    { label: m.profile_form_export_pdf_background_mist(), value: "mist" },
    { label: m.profile_form_export_pdf_background_blush(), value: "blush" },
    { label: m.profile_form_export_pdf_background_lavender(), value: "lavender" },
  ];
  const decorationOptions: ReadonlyArray<{ label: string; value: CvPdfDecoration }> = [
    { label: m.profile_form_export_pdf_decoration_none(), value: "none" },
    { label: m.profile_form_export_pdf_decoration_dots(), value: "dots" },
    { label: m.profile_form_export_pdf_decoration_frame(), value: "frame" },
  ];

  return (
    <fieldset className="min-w-0">
      <legend className="text-label font-semibold text-foreground-neutral">
        {m.profile_form_export_pdf_appearance()}
      </legend>
      <p className="mt-dimension-1 text-body-small text-foreground-muted">
        {m.profile_form_export_pdf_appearance_description()}
      </p>
      <div className="mt-dimension-3 grid gap-dimension-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.7fr)]">
        <VStack gap="x3">
          <div>
            <p className="mb-dimension-1 text-caption font-medium text-foreground-muted">
              {m.profile_form_export_pdf_background()}
            </p>
            <RadioGroup.Root
              aria-label={m.profile_form_export_pdf_background()}
              className="grid grid-cols-2 gap-dimension-2"
              onValueChange={(value) =>
                onChange({ ...appearance, background: value as CvPdfBackground })
              }
              value={appearance.background}
            >
              {backgroundOptions.map((option) => (
                <RadioGroup.Item
                  className="min-w-0 rounded-container border border-stroke-neutral bg-background-layer px-dimension-2 py-dimension-2 has-[[data-checked]]:border-border-brand"
                  key={option.value}
                  label={
                    <span className="inline-flex min-w-0 items-center gap-dimension-1-5">
                      <span
                        aria-hidden="true"
                        className="size-dimension-5 shrink-0 rounded-control-small border border-stroke-neutral"
                        style={{ backgroundColor: cvPdfBackgrounds[option.value].backgroundColor }}
                      />
                      <span className="truncate">{option.label}</span>
                    </span>
                  }
                  value={option.value}
                />
              ))}
            </RadioGroup.Root>
          </div>
          <div>
            <p className="mb-dimension-1 text-caption font-medium text-foreground-muted">
              {m.profile_form_export_pdf_decoration()}
            </p>
            <RadioGroup.Root
              aria-label={m.profile_form_export_pdf_decoration()}
              className="flex-row flex-wrap gap-dimension-2"
              onValueChange={(value) =>
                onChange({ ...appearance, decoration: value as CvPdfDecoration })
              }
              value={appearance.decoration}
            >
              {decorationOptions.map((option) => (
                <RadioGroup.Item
                  className="rounded-pill border border-stroke-neutral bg-background-layer px-dimension-3 py-dimension-2 has-[[data-checked]]:border-border-brand"
                  key={option.value}
                  label={option.label}
                  value={option.value}
                />
              ))}
            </RadioGroup.Root>
          </div>
        </VStack>
        <AppearancePreview appearance={appearance} />
      </div>
    </fieldset>
  );
}

function OptionGroup({
  items,
  onCheckedChange,
  selectedIds,
  title,
}: {
  readonly items: readonly OptionItem[];
  readonly onCheckedChange: (id: string, checked: boolean) => void;
  readonly selectedIds: readonly string[];
  readonly title: string;
}) {
  if (items.length === 0) return null;

  return (
    <fieldset className="min-w-0">
      <legend className="mb-dimension-1 text-label font-semibold text-foreground-neutral">
        {title}
      </legend>
      <VStack gap="x1">
        {items.map((item) => (
          <Checkbox
            checked={selectedIds.includes(item.id)}
            className="min-h-dimension-11 w-full items-start rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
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
  const [selection, setSelection] = useState(() => createDefaultCvPdfExportSelection(data));
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) setSelection(initialSelection ?? createDefaultCvPdfExportSelection(data));
  }, [data, initialSelection, open]);

  const updateItemSelection = (key: SelectionIdsKey, id: string, checked: boolean) => {
    setSelection((current) => {
      const ids = checked
        ? [...new Set([...current[key], id])]
        : current[key].filter((selectedId) => selectedId !== id);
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
              onChange={(appearance) => setSelection((current) => ({ ...current, appearance }))}
            />
            {data.avatarUrl ? (
              <fieldset>
                <legend className="mb-dimension-1 text-label font-semibold text-foreground-neutral">
                  {m.profile_form_avatar()}
                </legend>
                <Checkbox
                  checked={selection.includeAvatar}
                  className="min-h-dimension-11 w-full rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
                  label={m.profile_form_export_pdf_options_profile_image()}
                  onCheckedChange={(checked) =>
                    setSelection((current) => ({ ...current, includeAvatar: checked }))
                  }
                />
              </fieldset>
            ) : null}
            <OptionGroup
              items={positionOptions(data.positions)}
              onCheckedChange={(id, checked) => updateItemSelection("positionIds", id, checked)}
              selectedIds={selection.positionIds}
              title={m.cv_experience()}
            />
            <OptionGroup
              items={educationOptions(data.educations)}
              onCheckedChange={(id, checked) => updateItemSelection("educationIds", id, checked)}
              selectedIds={selection.educationIds}
              title={m.cv_education()}
            />
            <OptionGroup
              items={projectOptions(data.projects)}
              onCheckedChange={(id, checked) => updateItemSelection("projectIds", id, checked)}
              selectedIds={selection.projectIds}
              title={m.cv_projects()}
            />
            <OptionGroup
              items={certificationOptions(data.certifications)}
              onCheckedChange={(id, checked) =>
                updateItemSelection("certificationIds", id, checked)
              }
              selectedIds={selection.certificationIds}
              title={m.cv_certifications()}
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
