import type { CvPaper } from "@working-cv/cv-document";
import { DraftNotice, DraftTracker, useEditorDraft, useUnsavedWork } from "./editor-draft";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  Field,
  Grid,
  MonthPicker,
  TextField,
  Textarea,
  VStack,
} from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { getLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

interface PaperFormProps {
  readonly inDialog?: boolean;
  readonly initial?: CvPaper;
  readonly mode?: "edit";
  readonly onCancel?: () => void;
  readonly onSave: (data: Omit<CvPaper, "id">) => Promise<boolean | void>;
}

export function PaperForm({ inDialog = false, initial, mode, onCancel, onSave }: PaperFormProps) {
  const draft = useEditorDraft(`paper:${initial?.id ?? "new"}`, {
    authors: initial?.authors ?? "",
    description: initial?.description ?? "",
    venue: initial?.venue ?? "",
    title: initial?.title ?? "",
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? "",
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: draft.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        authors: value.authors || null,
        description: value.description || null,
        venue: value.venue,
        title: value.title,
        showInCv: value.showInCv,
        startDate: value.startDate || null,
        url: value.url || null,
      });
      if (saved !== false) draft.saved(value);
      if (!inDialog && !mode && saved !== false) {
        form.reset();
        draft.track(form.state.values);
        draft.saved(form.state.values);
      }
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork("saving:paper", isSubmitting);

  return (
    <Box
      aria-busy={isSubmitting || undefined}
      as="form"
      className={inDialog ? "flex min-h-0 flex-1 flex-col" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.values}>
        {(values) => <DraftTracker values={values} track={draft.track} />}
      </form.Subscribe>
      <Dialog.Body
        inert={isSubmitting || undefined}
        className={inDialog ? undefined : "overflow-visible p-0"}
      >
        <VStack className={inDialog ? undefined : "p-dimension-5"} gap="x5">
          {draft.notice ? (
            <DraftNotice
              onRestore={draft.pendingRecovery ? () => form.reset(draft.recover()) : undefined}
              onDiscard={() => form.reset(draft.discard())}
            />
          ) : null}
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="title"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.paper_form_title_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="paper-title"
                  invalid={field.state.meta.errors.length > 0}
                  required
                >
                  <Field.Label>{m.paper_form_title()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.paper_form_title_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                  {field.state.meta.errors[0] ? (
                    <Field.Error>{field.state.meta.errors[0]}</Field.Error>
                  ) : null}
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="venue">
              {(field) => (
                <Field.Root controlId="paper-venue">
                  <Field.Label>{m.paper_form_venue()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.paper_form_venue_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                  {field.state.meta.errors[0] ? (
                    <Field.Error>{field.state.meta.errors[0]}</Field.Error>
                  ) : null}
                </Field.Root>
              )}
            </form.Field>
          </Grid>

          <form.Field name="startDate">
            {(field) => (
              <Field.Root controlId="paper-date">
                <Field.Label>{m.paper_form_issue_date()}</Field.Label>
                <MonthPicker
                  ariaLabel={m.paper_form_issue_date()}
                  className="w-full"
                  labels={{
                    monthWheel: m.date_picker_month(),
                    toggle: m.date_picker_month_year(),
                    yearWheel: m.date_picker_year(),
                  }}
                  locale={getLocale()}
                  nextLabel={m.date_picker_next()}
                  previousLabel={m.date_picker_previous()}
                  value={field.state.value ? new Date(`${field.state.value}-01T00:00:00`) : null}
                  onValueChange={(date) =>
                    field.handleChange(
                      date
                        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
                        : "",
                    )
                  }
                  trigger={
                    <Button
                      aria-label={`${m.paper_form_issue_date()} ${field.state.value}`}
                      id="paper-date"
                      type="button"
                      variant="control"
                      weight="regular"
                      className="w-full"
                      suffix={<SelectorIcon />}
                      data-placeholder={field.state.value ? undefined : ""}
                    >
                      {field.state.value || m.paper_form_issue_date()}
                    </Button>
                  }
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="paper-description">
                <Field.Label>{m.paper_form_description()}</Field.Label>
                <Textarea
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  stretch
                />
              </Field.Root>
            )}
          </form.Field>

          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field name="authors">
              {(field) => (
                <Field.Root controlId="paper-authors">
                  <Field.Label>{m.paper_form_authors()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.paper_form_authors_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="url">
              {(field) => (
                <Field.Root controlId="paper-url">
                  <Field.Label>{m.paper_form_url()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.paper_form_url_placeholder()}
                    stretch
                    type="url"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
          </Grid>
          <form.Field name="showInCv">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="paper-show-in-cv"
                label={m.item_visibility_show_in_cv()}
                onCheckedChange={field.handleChange}
              />
            )}
          </form.Field>
        </VStack>
      </Dialog.Body>
      <Dialog.Footer>
        {mode === "edit" && onCancel ? (
          <Button disabled={isSubmitting} onClick={onCancel} type="button" variant="ghost">
            {m.paper_form_cancel()}
          </Button>
        ) : null}
        <Button loading={isSubmitting} type="submit">
          {mode === "edit" ? m.paper_form_update() : m.paper_form_add()}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
