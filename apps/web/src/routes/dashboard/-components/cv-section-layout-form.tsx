import { arrayMove } from "@dnd-kit/sortable";
import { resolveCvSectionLayout, type CvSectionLayout } from "@working-cv/cv-document";
import { Button, Switch } from "@working-cv/design-system";
import { useId, useState } from "react";
import type { CvSaveResult } from "~/hooks/use-cv-mutations";
import { m } from "~/paraglide/messages";
import { getDashboardSectionLabels } from "./dashboard-shell-config";
import { useUnsavedWork } from "./editor-changes";
import { SortableList } from "./sortable-list";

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
      <SortableList
        compact
        disabled={saving}
        getItemLabel={({ id }) => labels[id]}
        items={sections}
        keyExtractor={({ id }) => id}
        onReorder={(from, to) => {
          setSaved(false);
          setDraft(arrayMove(sections, from, to));
        }}
        renderItem={({ id, enabled }) => (
          <div className="flex items-center justify-between gap-dimension-2">
            <span className="min-w-0 break-words text-label font-medium">{labels[id]}</span>
            <Switch
              aria-label={labels[id]}
              checked={enabled}
              className="shrink-0"
              disabled={saving}
              onCheckedChange={(checked) => {
                setSaved(false);
                setDraft(
                  sections.map((section) =>
                    section.id === id ? { id, enabled: checked } : section,
                  ),
                );
              }}
            />
          </div>
        )}
      />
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
