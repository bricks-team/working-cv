import { defaultEmploymentType, type CvPosition } from "@working-cv/cv-document";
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
import { EmploymentTypeSelect } from "./employment-type-select";
import { MonthRangeFields } from "./month-range-fields";
import { CvDescriptionFieldLabel } from "./cv-description-field-label";
import { CompanyCombobox } from "./directory-combobox";
import { CvGalleryField, useCvGalleryImages } from "./cv-gallery-field";

export function PositionForm({ initial, onSave, renderFooter }: ListEditorFormProps<CvPosition>) {
  const gallery = useCvGalleryImages(initial?.images);
  const changes = useEditorChanges(`position:${initial?.id ?? "new"}`, {
    company: initial?.company ?? "",
    companyId: initial?.companyId,
    description: initial?.description ?? "",
    dates: editableCvDateRange(initial),
    employmentType: initial?.employmentType ?? defaultEmploymentType,
    location: initial?.location ?? "",
    role: initial?.role ?? "",
    showInCv: initial?.showInCv ?? true,
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await gallery.persist((images) =>
        onSave({
          company: value.company,
          companyId: value.companyId,
          description: value.description || null,
          endDate: value.dates.endDate,
          employmentType: value.employmentType,
          images,
          location: value.location || null,
          role: value.role,
          showInCv: value.showInCv,
          startDate: value.dates.startDate,
        }),
      );
      if (saved) changes.saved(value);
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const companyId = useStore(form.store, (state) => state.values.companyId);
  useUnsavedWork("saving:position", isSubmitting);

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
              name="company"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.position_form_company_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="company"
                  invalid={field.state.meta.errors.length > 0}
                  required
                >
                  <Field.Label>{m.position_form_company()}</Field.Label>
                  <CompanyCombobox
                    ariaDescribedBy={field.state.meta.errors.length ? "company-error" : undefined}
                    ariaLabel={m.position_form_company()}
                    companyId={companyId}
                    invalid={field.state.meta.errors.length > 0}
                    onChange={(name, nextCompanyId) => {
                      field.handleChange(name);
                      form.setFieldValue("companyId", nextCompanyId);
                    }}
                    placeholder={m.position_form_company_placeholder()}
                    value={field.state.value}
                  />
                  {field.state.meta.errors[0] ? (
                    <Field.Error id="company-error">{field.state.meta.errors[0]}</Field.Error>
                  ) : null}
                </Field.Root>
              )}
            </form.Field>
            <form.Field
              name="role"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.position_form_role_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root controlId="role" invalid={field.state.meta.errors.length > 0} required>
                  <Field.Label>{m.position_form_role()}</Field.Label>
                  <TextField
                    aria-required="true"
                    required={false}
                    aria-describedby={field.state.meta.errors.length ? "role-error" : undefined}
                    aria-label={m.position_form_role()}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.position_form_role_placeholder()}
                    stretch
                    standalone
                    type="text"
                    value={field.state.value}
                  />
                  {field.state.meta.errors[0] ? (
                    <Field.Error id="role-error">{field.state.meta.errors[0]}</Field.Error>
                  ) : null}
                </Field.Root>
              )}
            </form.Field>
          </Grid>

          <form.Field name="employmentType">
            {(field) => (
              <Field.Root controlId="employment-type">
                <Field.Label htmlFor="employment-type">
                  {m.position_form_employment_type()}
                </Field.Label>
                <EmploymentTypeSelect
                  className="w-full"
                  onValueChange={field.handleChange}
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>

          <form.Field
            name="dates"
            validators={{ onSubmit: ({ value }) => validateCvDateRange(value) }}
          >
            {(field) => (
              <MonthRangeFields
                endDateLabel={m.position_form_end_date()}
                endDatePlaceholder={m.position_form_end_date_placeholder()}
                error={field.state.meta.errors[0]}
                ongoingLabel={m.position_form_currently_working()}
                onChange={field.handleChange}
                startDateLabel={m.position_form_start_date()}
                startDatePlaceholder={m.position_form_start_date_placeholder()}
                value={field.state.value}
              />
            )}
          </form.Field>

          <form.Field name="location">
            {(field) => (
              <Field.Root controlId="location">
                <Field.Label>{m.position_form_location()}</Field.Label>
                <TextField
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.position_form_location_placeholder()}
                  stretch
                  type="text"
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="description">
                <CvDescriptionFieldLabel
                  label={m.position_form_description()}
                  section="positions"
                />
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.position_form_description_placeholder()}
                  rows={2}
                  stretch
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
                id="position-show-in-cv"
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
