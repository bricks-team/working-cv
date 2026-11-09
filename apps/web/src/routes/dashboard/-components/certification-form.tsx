import type { CvCertification } from "@working-cv/cv-document";
import { DraftNotice, DraftTracker, useEditorDraft, useUnsavedWork } from "./editor-draft";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  Field,
  Grid,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import { MonthRangeFields } from "./month-range-fields";

interface CertificationFormProps {
  readonly inDialog?: boolean;
  readonly initial?: CvCertification;
  readonly mode?: "edit";
  readonly onCancel?: () => void;
  readonly onSave: (data: Omit<CvCertification, "id">) => Promise<boolean | void>;
}

export function CertificationForm({
  inDialog = false,
  initial,
  mode,
  onCancel,
  onSave,
}: CertificationFormProps) {
  const draft = useEditorDraft(`certification:${initial?.id ?? "new"}`, {
    credentialId: initial?.credentialId ?? "",
    endDate: initial?.endDate ?? "",
    issuer: initial?.issuer ?? "",
    name: initial?.name ?? "",
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? "",
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: draft.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        credentialId: value.credentialId || null,
        endDate: value.endDate || null,
        issuer: value.issuer,
        name: value.name,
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
  useUnsavedWork("saving:certification", isSubmitting);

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

          <MonthRangeFields
            endDate={form.state.values.endDate}
            endDateLabel={m.certification_form_expiration_date()}
            endDatePlaceholder={m.certification_form_no_expiration()}
            onEndDateChange={(value) => form.setFieldValue("endDate", value)}
            onStartDateChange={(value) => form.setFieldValue("startDate", value)}
            startDate={form.state.values.startDate}
            startDateLabel={m.certification_form_issue_date()}
            startDatePlaceholder={m.certification_form_issue_date_placeholder()}
          />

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
      <Dialog.Footer>
        {mode === "edit" && onCancel ? (
          <Button disabled={isSubmitting} onClick={onCancel} type="button" variant="ghost">
            {m.certification_form_cancel()}
          </Button>
        ) : null}
        <Button loading={isSubmitting} type="submit">
          {mode === "edit" ? m.certification_form_update() : m.certification_form_add()}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
