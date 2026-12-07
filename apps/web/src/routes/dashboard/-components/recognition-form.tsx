import type { CvAward, CvPaper } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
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
import { MarkdownFieldHeader } from "./markdown-field-header";

type RecognitionFormProps = {
  readonly inDialog?: boolean;
  readonly mode?: "edit";
  readonly onCancel?: () => void;
} & (
  | {
      readonly kind?: "paper";
      readonly initial?: CvPaper;
      readonly onSave: (data: Omit<CvPaper, "id">) => Promise<boolean | void>;
    }
  | {
      readonly kind: "award";
      readonly initial?: CvAward;
      readonly onSave: (data: Omit<CvAward, "id">) => Promise<boolean | void>;
    }
);

export function RecognitionForm(props: RecognitionFormProps) {
  const { inDialog = false, initial, mode, onCancel } = props;
  const isAward = props.kind === "award";
  const prefix = isAward ? "award" : "paper";
  const dateLabel = isAward ? m.award_form_date() : m.paper_form_issue_date();
  const changes = useEditorChanges(`${prefix}:${initial?.id ?? "new"}`, {
    authors: props.kind === "award" ? "" : (props.initial?.authors ?? ""),
    description: initial?.description ?? "",
    organization:
      props.kind === "award" ? (props.initial?.issuer ?? "") : (props.initial?.venue ?? ""),
    title: initial?.title ?? "",
    showInCv: initial?.showInCv ?? true,
    startDate: initial?.startDate ?? "",
    url: initial?.url ?? "",
  });
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const data = {
        description: value.description || null,
        title: isAward ? value.title.trim() : value.title,
        showInCv: value.showInCv,
        startDate: value.startDate || null,
        url: value.url || null,
      };
      const saved = await (props.kind === "award"
        ? props.onSave({ ...data, issuer: value.organization.trim() || null })
        : props.onSave({ ...data, authors: value.authors || null, venue: value.organization }));
      if (saved !== false) changes.saved(value);
      if (!inDialog && !mode && saved !== false) {
        form.reset();
        changes.track(form.state.values);
        changes.saved(form.state.values);
      }
    },
  });

  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork(`saving:${prefix}`, isSubmitting);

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
              <Field.Root controlId={`${prefix}-date`}>
                <Field.Label>{dateLabel}</Field.Label>
                <MonthPicker
                  ariaLabel={dateLabel}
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
                      aria-label={`${dateLabel} ${field.state.value}`}
                      id={`${prefix}-date`}
                      type="button"
                      variant="control"
                      weight="regular"
                      className="w-full"
                      suffix={<SelectorIcon />}
                      data-placeholder={field.state.value ? undefined : ""}
                    >
                      {field.state.value || dateLabel}
                    </Button>
                  }
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId={`${prefix}-description`}>
                {isAward ? (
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

          <Grid className="sm:grid-cols-2" gap="x4">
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
      <Dialog.Footer>
        {mode === "edit" && onCancel ? (
          <Button disabled={isSubmitting} onClick={onCancel} type="button" variant="ghost">
            {m.paper_form_cancel()}
          </Button>
        ) : null}
        <Button loading={isSubmitting} type="submit">
          {isAward && mode === "edit" ? m.award_form_update() : null}
          {isAward && mode !== "edit" ? m.award_form_add() : null}
          {!isAward && mode === "edit" ? m.paper_form_update() : null}
          {!isAward && mode !== "edit" ? m.paper_form_add() : null}
        </Button>
      </Dialog.Footer>
    </Box>
  );
}
