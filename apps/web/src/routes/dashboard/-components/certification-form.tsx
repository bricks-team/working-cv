import type { CvCertification } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
import { useForm, useStore } from "@tanstack/react-form";
import { Box, Checkbox, Dialog, Field, Grid, TextField, VStack } from "@working-cv/design-system";
import { validateCvDateRange } from "~/lib/cv-date";
import { m } from "~/paraglide/messages";
import type { ListEditorFormProps } from "./list-section-editor";
import { MonthRangeFields } from "./month-range-fields";

export function CertificationForm({
  initial,
  onSave,
  renderFooter,
}: ListEditorFormProps<CvCertification>) {
  const changes = useEditorChanges(`certification:${initial?.id ?? "new"}`, {
    credentialId: initial?.credentialId ?? "",
    dates: { endDate: initial?.endDate ?? null, startDate: initial?.startDate ?? null },
    issuer: initial?.issuer ?? "",
    name: initial?.name ?? "",
    showInCv: initial?.showInCv ?? true,
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        credentialId: value.credentialId || null,
        endDate: value.dates.endDate,
        issuer: value.issuer,
        name: value.name,
        showInCv: value.showInCv,
        startDate: value.dates.startDate,
        url: value.url || null,
      });
      if (saved) changes.saved(value);
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork("saving:certification", isSubmitting);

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
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="name"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.certification_form_name_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="certification-name"
                  invalid={field.state.meta.errors.length > 0}
                  required
                >
                  <Field.Label>{m.certification_form_name()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.certification_form_name_placeholder()}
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
            <form.Field
              name="issuer"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.certification_form_issuer_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="certification-issuer"
                  invalid={field.state.meta.errors.length > 0}
                  required
                >
                  <Field.Label>{m.certification_form_issuer()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.certification_form_issuer_placeholder()}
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

          <form.Field
            name="dates"
            validators={{ onSubmit: ({ value }) => validateCvDateRange(value) }}
          >
            {(field) => (
              <MonthRangeFields
                endDateLabel={m.certification_form_expiration_date()}
                endDatePlaceholder={m.certification_form_no_expiration()}
                error={field.state.meta.errors[0]}
                onChange={field.handleChange}
                startDateLabel={m.certification_form_issue_date()}
                startDatePlaceholder={m.certification_form_issue_date_placeholder()}
                value={field.state.value}
              />
            )}
          </form.Field>

          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field name="credentialId">
              {(field) => (
                <Field.Root controlId="certification-credential-id">
                  <Field.Label>{m.certification_form_credential_id()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.certification_form_credential_id_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                </Field.Root>
              )}
            </form.Field>
            <form.Field name="url">
              {(field) => (
                <Field.Root controlId="certification-url">
                  <Field.Label>{m.certification_form_url()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.certification_form_url_placeholder()}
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
                id="certification-show-in-cv"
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
