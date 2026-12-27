import type { CvEducation } from "@working-cv/cv-document";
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
import { editableCvDateRange, validateCvDateRange } from "~/lib/cv-date";
import { m } from "~/paraglide/messages";
import type { ListEditorFormProps } from "./list-section-editor";
import { MonthRangeFields } from "./month-range-fields";
import { CvDescriptionFieldLabel } from "./cv-description-field-label";
import { SchoolCombobox } from "./directory-combobox";

export function EducationForm({ initial, onSave, renderFooter }: ListEditorFormProps<CvEducation>) {
  const changes = useEditorChanges(`education:${initial?.id ?? "new"}`, {
    degree: initial?.degree ?? "",
    description: initial?.description ?? "",
    dates: editableCvDateRange(initial),
    fieldOfStudy: initial?.fieldOfStudy ?? "",
    doubleMajor: initial?.doubleMajor ?? "",
    institution: initial?.institution ?? "",
    institutionId: initial?.institutionId,
    location: initial?.location ?? "",
    showInCv: initial?.showInCv ?? true,
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        degree: value.degree || null,
        description: value.description || null,
        endDate: value.dates.endDate,
        fieldOfStudy: value.fieldOfStudy || null,
        doubleMajor: value.doubleMajor || null,
        institution: value.institution,
        institutionId: value.institutionId,
        location: value.location || null,
        showInCv: value.showInCv,
        startDate: value.dates.startDate,
      });
      if (saved) changes.saved(value);
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const institutionId = useStore(form.store, (state) => state.values.institutionId);
  useUnsavedWork("saving:education", isSubmitting);

  return (
    <Box
      aria-busy={isSubmitting || undefined}
      as="form"
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.values}>
        {(values) => <ChangesTracker values={values} track={changes.track} />}
      </form.Subscribe>
      <Dialog.Body inert={isSubmitting || undefined}>
        <VStack gap="x4">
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
                  institutionId={institutionId}
                  invalid={field.state.meta.errors.length > 0}
                  onChange={(name, nextInstitutionId) => {
                    field.handleChange(name);
                    form.setFieldValue("institutionId", nextInstitutionId);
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
                <Field.Root className="sm:col-span-2" controlId="education-double-major">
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

          <form.Field
            name="dates"
            validators={{ onSubmit: ({ value }) => validateCvDateRange(value) }}
          >
            {(field) => (
              <MonthRangeFields
                endDateLabel={m.education_form_end_date()}
                endDatePlaceholder={m.education_form_end_date_placeholder()}
                error={field.state.meta.errors[0]}
                ongoingLabel={m.education_form_currently_studying()}
                onChange={field.handleChange}
                startDateLabel={m.education_form_start_date()}
                startDatePlaceholder={m.education_form_start_date_placeholder()}
                value={field.state.value}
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
                <CvDescriptionFieldLabel
                  label={m.education_form_description()}
                  section="educations"
                />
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
      {renderFooter({ isSubmitting })}
    </Box>
  );
}
