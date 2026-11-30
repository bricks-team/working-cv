import { arrayMove } from "@dnd-kit/sortable";
import { resolveCvSectionLayout, type CvSectionLayout } from "@working-cv/cv-document";
import { Button, IconButton, Switch } from "@working-cv/design-system";
import { ChevronDownIcon } from "@working-cv/icon";
import { useId, useState } from "react";
import type { CvSaveResult } from "~/hooks/use-cv-mutations";
import { m } from "~/paraglide/messages";
import { getDashboardSectionLabels } from "./dashboard-shell-config";
import { useUnsavedWork } from "./editor-changes";

export function CvSectionLayoutForm({
  layout,
  onSave,
}: {
  readonly layout?: CvSectionLayout;
  readonly onSave: (layout: CvSectionLayout) => Promise<CvSaveResult>;
}) {
  const titleId = useId();
  const [draft, setDraft] = useState<CvSectionLayout | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const sections = draft ?? resolveCvSectionLayout(layout);
  const labels = getDashboardSectionLabels();
  const changed = JSON.stringify(sections) !== JSON.stringify(resolveCvSectionLayout(layout));
  useUnsavedWork("section-layout", changed);
  useUnsavedWork("saving:section-layout", saving);

  return (
    <form
      aria-labelledby={titleId}
      className="mb-dimension-6 space-y-dimension-3 rounded-container border border-border bg-background-layer-elevated p-dimension-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!changed || saving) return;
        setSaving(true);
        try {
          if ((await onSave(sections)).draftSaved) {
            setDraft(null);
            setSaved(true);
          }
        } finally {
          setSaving(false);
        }
      }}
    >
      <h3 className="text-label font-semibold" id={titleId}>
        {m.cv_section_layout()}
      </h3>
      <p className="text-body-small text-foreground-muted">{m.cv_section_layout_description()}</p>
      <ol className="divide-y divide-border">
        {sections.map(({ id, enabled }, index) => (
          <li className="flex items-center justify-between gap-dimension-2 py-dimension-2" key={id}>
            <Switch
              checked={enabled}
              disabled={saving}
              label={labels[id]}
              onCheckedChange={(checked) => {
                setSaved(false);
                setDraft(
                  sections.map((section) =>
                    section.id === id ? { id, enabled: checked } : section,
                  ),
                );
              }}
            />
            <div className="flex shrink-0 gap-dimension-1">
              <IconButton
                aria-label={m.cv_section_move_up({ section: labels[id] })}
                disabled={saving || index === 0}
                onClick={() => {
                  setSaved(false);
                  setDraft(arrayMove(sections, index, index - 1));
                }}
                type="button"
                icon={<ChevronDownIcon className="rotate-180" />}
                variant="ghost"
              />
              <IconButton
                aria-label={m.cv_section_move_down({ section: labels[id] })}
                disabled={saving || index === sections.length - 1}
                onClick={() => {
                  setSaved(false);
                  setDraft(arrayMove(sections, index, index + 1));
                }}
                type="button"
                icon={<ChevronDownIcon />}
                variant="ghost"
              />
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-dimension-3">
        <Button disabled={!changed} loading={saving} type="submit">
          {m.cv_section_layout_save()}
        </Button>
        <output className="text-body-small text-foreground-muted">
          {saved ? m.cv_section_layout_saved() : null}
        </output>
      </div>
    </form>
  );
}
