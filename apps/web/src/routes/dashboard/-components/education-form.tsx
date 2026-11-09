import type { CvEducation } from "@working-cv/cv-document";
import { DraftNotice, DraftTracker, useEditorDraft, useUnsavedWork } from "./editor-draft";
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
import { m } from "~/paraglide/messages";
import { MonthRangeFields } from "./month-range-fields";
import { MarkdownFieldHeader } from "./markdown-field-header";
import { SchoolCombobox } from "./directory-combobox";

interface EducationFormProps {
  readonly inDialog?: boolean;
  readonly initial?: CvEducation;
  readonly mode?: "edit";
  readonly onCancel?: () => void;
  readonly onSave: (data: Omit<CvEducation, "id">) => Promise<boolean | void>;
}

export function EducationForm({
  inDialog = false,
  initial,
  mode,
  onCancel,
  onSave,
}: EducationFormProps) {
  const draft = useEditorDraft(`education:${initial?.id ?? "new"}`, {
    currentlyStudying: Boolean(initial?.startDate && !initial.endDate),
    degree: initial?.degree ?? "",
    description: initial?.description ?? "",
    endDate: initial?.endDate ?? "",
    fieldOfStudy: initial?.fieldOfStudy ?? "",
    doubleMajor: initial?.doubleMajor ?? "",
    institution: initial?.institution ?? "",
    institutionId: initial?.institutionId,
    location: initial?.location ?? "",
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? "",
  });
  const form = useForm({
    defaultValues: draft.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        degree: value.degree || null,
        description: value.description || null,
        endDate: value.currentlyStudying ? null : value.endDate || null,
        fieldOfStudy: value.fieldOfStudy || null,
        doubleMajor: value.doubleMajor || null,
        institution: value.institution,
        institutionId: value.institutionId,
        location: value.location || null,
        showInCv: value.showInCv,
        startDate: value.startDate || null,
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
  useUnsavedWork("saving:education", isSubmitting);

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
          <form.Field
            name="institution"
            validators={{
              onSubmit: ({ value }) =>
                !value.trim() ? m.education_form_institution_required() : undefined,
            }}
          >
            {(field) => (
              <Field.Root
                controlId="education-institution"
                invalid={field.state.meta.errors.length > 0}
                required
              >
                <Field.Label>{m.education_form_institution()}</Field.Label>
                <SchoolCombobox
                  ariaDescribedBy="education-institution-error"
                  ariaLabel={m.education_form_institution()}
                  institutionId={form.state.values.institutionId}
                  invalid={field.state.meta.errors.length > 0}
                  onChange={(name, institutionId) => {
                    field.handleChange(name);
                    form.setFieldValue("institutionId", institutionId);
                  }}
                  placeholder={m.education_form_institution_placeholder()}
                  value={field.state.value}
                />
                {field.state.meta.errors[0] ? (
                  <Field.Error id="education-institution-error">
                    {field.state.meta.errors[0]}
                  </Field.Error>
                ) : null}
              </Field.Root>
            )}
          </form.Field>

          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field name="degree">
              {(field) => (
                <Field.Root controlId="education-degree">
                  <Field.Label>{m.education_form_degree()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.education_form_degree_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="fieldOfStudy">
              {(field) => (
                <Field.Root controlId="education-field-of-study">
                  <Field.Label>{m.education_form_field_of_study()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.education_form_field_of_study_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="doubleMajor">
              {(field) => (
                <Field.Root controlId="education-double-major">
                  <Field.Label>{m.education_form_double_major()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.education_form_double_major_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
          </Grid>

          <form.Subscribe
            selector={(state) => ({
              currentlyStudying: state.values.currentlyStudying,
              endDate: state.values.endDate,
              startDate: state.values.startDate,
            })}
          >
            {(values) => (
              <MonthRangeFields
                endDate={values.endDate}
                endDateDisabled={values.currentlyStudying}
                endDateLabel={m.education_form_end_date()}
                endDatePlaceholder={m.education_form_end_date_placeholder()}
                onEndDateChange={(value) => form.setFieldValue("endDate", value)}
                onStartDateChange={(value) => form.setFieldValue("startDate", value)}
                startDate={values.startDate}
                startDateLabel={m.education_form_start_date()}
                startDatePlaceholder={m.education_form_start_date_placeholder()}
              />
            )}
          </form.Subscribe>

          <form.Field name="currentlyStudying">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="currently-studying"
                label={m.education_form_currently_studying()}
                onCheckedChange={(checked) => {
                  field.handleChange(checked);
                  if (checked) form.setFieldValue("endDate", "");
                }}
              />
            )}
          </form.Field>

          <form.Field name="location">
            {(field) => (
              <Field.Root controlId="education-location">
                <Field.Label>{m.education_form_location()}</Field.Label>
                <TextField
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.education_form_location_placeholder()}
                  stretch
                  type="text"
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="education-description">
                <MarkdownFieldHeader label={m.education_form_description()} />
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.education_form_description_placeholder()}
                  rows={3}
                  stretch
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="showInCv">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="education-show-in-cv"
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
            {m.education_form_cancel()}
          </Button>
        ) : null}
        <Button loading={isSubmitting} type="submit">
          {mode === "edit" ? m.education_form_update() : m.education_form_add()}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
