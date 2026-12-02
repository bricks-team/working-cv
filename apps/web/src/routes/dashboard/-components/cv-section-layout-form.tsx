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
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const saving = status === "saving";
  const savedLayout = resolveCvSectionLayout(layout);
  const sections = draft ?? savedLayout;
  const labels = getDashboardSectionLabels();
  const changed = draft !== null && JSON.stringify(draft) !== JSON.stringify(savedLayout);
  useUnsavedWork("section-layout", changed);
  useUnsavedWork("saving:section-layout", saving);

  return (
    <form
      aria-labelledby={titleId}
      className="space-y-dimension-3 rounded-container border border-border bg-background-layer-elevated p-dimension-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!changed || saving) return;
        setStatus("saving");
        try {
          const { draftSaved } = await onSave(sections);
          if (draftSaved) setDraft(null);
          setStatus(draftSaved ? "saved" : "idle");
        } catch (error) {
          setStatus("idle");
          throw error;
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
          setStatus("idle");
          setDraft(arrayMove(sections, from, to));
        }}
        renderItem={({ id, enabled }) => (
          <Switch
            checked={enabled}
            className="w-full min-w-0 justify-between gap-dimension-2 break-words"
            disabled={saving}
            label={labels[id]}
            labelPosition="start"
            onCheckedChange={(checked) => {
              setStatus("idle");
              setDraft(
                sections.map((section) => (section.id === id ? { id, enabled: checked } : section)),
              );
            }}
          />
        )}
      />
      <div className="flex flex-wrap items-center gap-dimension-3">
        <Button disabled={!changed} loading={saving} type="submit">
          {m.cv_section_layout_save()}
        </Button>
        <output className="text-body-small text-foreground-muted">
          {status === "saved" ? m.cv_section_layout_saved() : null}
        </output>
      </div>
    </form>
  );
}
