import type { CvProject } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Box,
  Checkbox,
  Dialog,
  Field,
  Grid,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { projectTagCandidates } from "~/i18n/constants";
import { editableCvDateRange, validateCvDateRange } from "~/lib/cv-date";
import { m } from "~/paraglide/messages";
import type { ListEditorFormProps } from "./list-section-editor";
import { TagPickerField } from "./tag-picker-field";
import { MonthRangeFields } from "./month-range-fields";
import { CvDescriptionFieldLabel } from "./cv-description-field-label";
import { CvGalleryField, useCvGalleryImages } from "./cv-gallery-field";

interface ProjectFormProps extends ListEditorFormProps<CvProject> {
  readonly section: "projects" | "openSource";
}

export function ProjectForm({ section, initial, onSave, renderFooter }: ProjectFormProps) {
  const gallery = useCvGalleryImages(initial?.images);
  const changes = useEditorChanges(`project:${initial?.id ?? "new"}`, {
    description: initial?.description ?? "",
    dates: editableCvDateRange(initial),
    kind: initial?.kind ?? "",
    showInCv: initial?.showInCv ?? true,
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
          endDate: value.dates.endDate,
          images,
          kind: value.kind || null,
          showInCv: value.showInCv,
          startDate: value.dates.startDate,
          tags: value.tags,
          title: value.title,
          url: value.url || null,
        }),
      );
      if (saved) changes.saved(value);
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork("saving:project", isSubmitting);

  return (
    <Box
      aria-busy={isSubmitting || gallery.processing || undefined}
      as="form"
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (gallery.processing) return;
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.values}>
        {(values) => <ChangesTracker values={values} track={changes.track} />}
      </form.Subscribe>
      <Dialog.Body inert={isSubmitting || undefined}>
        <VStack gap="x4">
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
          <form.Field
            name="dates"
            validators={{ onSubmit: ({ value }) => validateCvDateRange(value) }}
          >
            {(field) => (
              <MonthRangeFields
                endDateLabel={m.project_form_end_date()}
                endDatePlaceholder={m.project_form_end_date_placeholder()}
                error={field.state.meta.errors[0]}
                ongoingLabel={m.project_form_ongoing()}
                onChange={field.handleChange}
                startDateLabel={m.project_form_start_date()}
                startDatePlaceholder={m.project_form_start_date_placeholder()}
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="description">
                <CvDescriptionFieldLabel label={m.project_form_description()} section={section} />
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
      {renderFooter({ isSubmitting, processing: gallery.processing })}
    </Box>
  );
}
