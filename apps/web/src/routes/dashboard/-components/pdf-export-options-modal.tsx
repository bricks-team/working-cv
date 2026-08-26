import { Box, Button, Checkbox, Dialog, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import type { CertificationData, EducationData, PositionData, ProjectData } from "~/lib/types";
import type { CvPdfData } from "~/lib/export-cv-pdf";
import {
  createDefaultCvPdfExportSelection,
  type CvPdfExportSelection,
} from "~/lib/pdf-export-options";
import { m } from "~/paraglide/messages";

type SelectionIdsKey = Exclude<keyof CvPdfExportSelection, "includeAvatar">;

interface PdfExportOptionsModalProps {
  readonly data: CvPdfData;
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
  onConfirm,
  onOpenChange,
  open,
}: PdfExportOptionsModalProps) {
  const [selection, setSelection] = useState(() => createDefaultCvPdfExportSelection(data));
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) setSelection(createDefaultCvPdfExportSelection(data));
  }, [data, open]);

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
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Content size="large">
        <Dialog.Close aria-label={m.profile_form_export_pdf_options_close()} disabled={exporting} />
        <Dialog.Header>
          <Dialog.Title>{m.profile_form_export_pdf_options_title()}</Dialog.Title>
          <Dialog.Description>{m.profile_form_export_pdf_options_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x4">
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
