import type { CvProject } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  Field,
  Grid,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { projectTagCandidates } from "~/i18n/constants";
import { m } from "~/paraglide/messages";
import { TagPickerField } from "./tag-picker-field";
import { MonthRangeFields } from "./month-range-fields";
import { MarkdownFieldHeader } from "./markdown-field-header";
import { CvGalleryField, useCvGalleryImages } from "./cv-gallery-field";

interface ProjectFormProps {
  readonly section: "projects" | "openSource";
  readonly inDialog?: boolean;
  initial?: CvProject;
  mode?: "edit";
  onCancel?: () => void;
  onSave: (data: Omit<CvProject, "id">) => Promise<boolean>;
}

export function ProjectForm({
  inDialog = false,
  section,
  initial,
  mode,
  onCancel,
  onSave,
}: ProjectFormProps) {
  const submitLabel =
    section === "openSource"
      ? { add: m.cv_add_open_source, edit: m.cv_edit_open_source }
      : { add: m.project_form_add_project, edit: m.project_form_update_project };
  const gallery = useCvGalleryImages(initial?.images);
  const changes = useEditorChanges(`project:${initial?.id ?? "new"}`, {
    description: initial?.description ?? "",
    endDate: initial?.endDate ?? "",
    kind: initial?.kind ?? "",
    ongoing: Boolean(initial?.startDate && !initial.endDate),
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? "",
    tags: initial?.tags ?? [],
    title: initial?.title ?? "",
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await gallery.persist((images) =>
        onSave({
          description: value.description || null,
          endDate: value.ongoing ? null : value.endDate || null,
          images,
          kind: value.kind || null,
          showInCv: value.showInCv,
          startDate: value.startDate || null,
          tags: value.tags,
          title: value.title,
          url: value.url || null,
        }),
      );
      if (saved) changes.saved(value);
      if (!inDialog && !mode && saved) {
        form.reset();
        changes.track(form.state.values);
        changes.saved(form.state.values);
        gallery.reset();
      }
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork("saving:project", isSubmitting);

  return (
    <Box
      aria-busy={isSubmitting || gallery.processing || undefined}
      as="form"
      className={inDialog ? "flex min-h-0 flex-1 flex-col" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (gallery.processing) return;
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.values}>
        {(values) => <ChangesTracker values={values} track={changes.track} />}
      </form.Subscribe>
      <Dialog.Body
        inert={isSubmitting || undefined}
        className={inDialog ? undefined : "overflow-visible p-0"}
      >
        <VStack className={inDialog ? undefined : "p-dimension-5"} gap="x5">
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="title"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.project_form_title_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root controlId="title" invalid={field.state.meta.errors.length > 0} required>
                  <Field.Label>{m.project_form_title()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-required="true"
                    required={false}
                    placeholder={
                      section === "openSource"
                        ? m.cv_open_source()
                        : m.project_form_title_placeholder()
                    }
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
            <form.Field name="kind">
              {(field) => (
                <Field.Root controlId="kind">
                  <Field.Label>{m.project_form_kind()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.project_form_kind_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="url">
              {(field) => (
                <Field.Root className="sm:col-span-2" controlId="url">
                  <Field.Label>{m.project_form_url()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.project_form_url_placeholder()}
                    stretch
                    type="url"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
          </Grid>
          <form.Subscribe
            selector={(state) => ({
              endDate: state.values.endDate,
              ongoing: state.values.ongoing,
              startDate: state.values.startDate,
            })}
          >
            {(values) => (
              <MonthRangeFields
                endDate={values.endDate}
                endDateDisabled={values.ongoing}
                endDateLabel={m.project_form_end_date()}
                endDatePlaceholder={m.project_form_end_date_placeholder()}
                onEndDateChange={(value) => form.setFieldValue("endDate", value)}
                onStartDateChange={(value) => form.setFieldValue("startDate", value)}
                startDate={values.startDate}
                startDateLabel={m.project_form_start_date()}
                startDatePlaceholder={m.project_form_start_date_placeholder()}
              />
            )}
          </form.Subscribe>
          <form.Field name="ongoing">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="project-ongoing"
                label={m.project_form_ongoing()}
                onCheckedChange={(checked) => {
                  field.handleChange(checked);
                  if (checked) form.setFieldValue("endDate", "");
                }}
              />
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="description">
                <MarkdownFieldHeader label={m.project_form_description()} />
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.project_form_description_placeholder()}
                  rows={2}
                  stretch
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="tags">
            {(field) => (
              <Field.Root controlId="tags">
                <Field.Label>{m.project_form_tags()}</Field.Label>
                <TagPickerField
                  ariaLabel={m.project_form_tags()}
                  candidates={projectTagCandidates}
                  onValueChange={field.handleChange}
                  placeholder={m.project_form_tags_placeholder()}
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <CvGalleryField {...gallery} />
          <form.Field name="showInCv">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="project-show-in-cv"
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
            {m.project_form_cancel()}
          </Button>
        ) : null}
        <Button loading={isSubmitting || gallery.processing} type="submit">
          {submitLabel[mode ?? "add"]()}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
