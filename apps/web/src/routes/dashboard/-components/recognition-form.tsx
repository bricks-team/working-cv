import { cvRecognitionDescriptionFormat } from "@working-cv/cv-document/description-format";
import type { CvAward, CvPaper } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Box,
  Checkbox,
  Dialog,
  Field,
  Grid,
  TextField,
  Textarea,
  VStack,
} from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import type { ListEditorFormProps } from "./list-section-editor";
import { MarkdownFieldHeader } from "./markdown-field-header";
import { MonthField } from "./month-range-fields";

type RecognitionFormProps =
  | (ListEditorFormProps<CvPaper> & { readonly kind?: "paper" })
  | (ListEditorFormProps<CvAward> & { readonly kind: "award" });

export function RecognitionForm(props: RecognitionFormProps) {
  const { initial, renderFooter } = props;
  const isAward = props.kind === "award";
  const prefix = isAward ? "award" : "paper";
  const changes = useEditorChanges(`${prefix}:${initial?.id ?? "new"}`, {
    authors: props.kind === "award" ? "" : (props.initial?.authors ?? ""),
    description: initial?.description ?? "",
    organization:
      props.kind === "award" ? (props.initial?.issuer ?? "") : (props.initial?.venue ?? ""),
    title: initial?.title ?? "",
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? null,
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const data = {
        description: value.description || null,
        title: isAward ? value.title.trim() : value.title,
        showInCv: value.showInCv,
        startDate: value.startDate,
        url: value.url || null,
      };
      const saved = await (props.kind === "award"
        ? props.onSave({ ...data, issuer: value.organization.trim() || null })
        : props.onSave({ ...data, authors: value.authors || null, venue: value.organization }));
      if (saved) changes.saved(value);
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork(`saving:${prefix}`, isSubmitting);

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
              name="title"
              validators={{
                onSubmit: ({ value }) => {
                  if (value.trim()) return undefined;
                  return isAward ? m.award_form_title_required() : m.paper_form_title_required();
                },
              }}
            >
              {(field) => (
                <Field.Root
                  controlId={`${prefix}-title`}
                  invalid={field.state.meta.errors.length > 0}
                  required
                >
                  <Field.Label>{isAward ? m.award_form_title() : m.paper_form_title()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={isAward ? undefined : m.paper_form_title_placeholder()}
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
            <form.Field name="organization">
              {(field) => (
                <Field.Root controlId={`${prefix}-venue`}>
                  <Field.Label>
                    {isAward ? m.award_form_issuer() : m.paper_form_venue()}
                  </Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={isAward ? undefined : m.paper_form_venue_placeholder()}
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
              <MonthField
                label={isAward ? m.award_form_date() : m.paper_form_issue_date()}
                onChange={field.handleChange}
                value={field.state.value}
              />
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId={`${prefix}-description`}>
                {cvRecognitionDescriptionFormat[isAward ? "awards" : "papers"] === "markdown" ? (
                  <MarkdownFieldHeader label={m.paper_form_description()} />
                ) : (
                  <Field.Label>{m.paper_form_description()}</Field.Label>
                )}
                <Textarea
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  stretch
                />
              </Field.Root>
            )}
          </form.Field>

          <Grid className={isAward ? undefined : "sm:grid-cols-2"} gap="x4">
            {isAward ? null : (
              <form.Field name="authors">
                {(field) => (
                  <Field.Root controlId={`${prefix}-authors`}>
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
            )}
            <form.Field name="url">
              {(field) => (
                <Field.Root controlId={`${prefix}-url`}>
                  <Field.Label>{isAward ? m.award_form_url() : m.paper_form_url()}</Field.Label>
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
                id={`${prefix}-show-in-cv`}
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
