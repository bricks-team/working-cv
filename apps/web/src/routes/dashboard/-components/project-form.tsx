import { useForm } from "@tanstack/react-form";
import {
  Box,
  Button,
  Dialog,
  Field,
  Grid,
  HStack,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import type { ProjectData } from "~/lib/types";
import { projectTagCandidates } from "~/i18n/constants";
import { m } from "~/paraglide/messages";
import { TagPickerField } from "./tag-picker-field";

interface ProjectFormProps {
  readonly inDialog?: boolean;
  initial?: ProjectData;
  mode?: "edit";
  onCancel?: () => void;
  onSave: (data: Omit<ProjectData, "id">) => Promise<boolean | void>;
}

export function ProjectForm({
  inDialog = false,
  initial,
  mode,
  onCancel,
  onSave,
}: ProjectFormProps) {
  const form = useForm({
    defaultValues: {
      description: initial?.description ?? "",
      kind: initial?.kind ?? "",
      period: initial?.period ?? "",
      tags: initial?.tags ?? [],
      title: initial?.title ?? "",
      url: initial?.url ?? "",
    },
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        description: value.description || null,
        kind: value.kind || null,
        period: value.period || null,
        tags: value.tags,
        title: value.title,
        url: value.url || null,
      });
      if (!mode && saved !== false) form.reset();
    },
  });

  return (
    <Box
      aria-busy={form.state.isSubmitting || undefined}
      as="form"
      className={inDialog ? "flex min-h-0 flex-1 flex-col" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Dialog.Body className={inDialog ? "p-0" : "overflow-visible p-0"}>
        <VStack className="p-dimension-5" gap="x5">
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="title"
              validators={{
                onSubmit: ({ value }) => (!value.trim() ? m.project_form_title() : undefined),
              }}
            >
              {(field) => (
                <Field.Root controlId="title" invalid={field.state.meta.errors.length > 0} required>
                  <Field.Label>{m.project_form_title()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.project_form_title_placeholder()}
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
            <form.Field name="period">
              {(field) => (
                <Field.Root controlId="period">
                  <Field.Label>{m.project_form_period()}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.project_form_period_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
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
                <Field.Root controlId="url">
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
          <form.Field name="description">
            {(field) => (
              <Field.Root controlId="description">
                <Field.Label>{m.project_form_description()}</Field.Label>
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
                  candidates={[...projectTagCandidates]}
                  onValueChange={field.handleChange}
                  placeholder={m.project_form_tags_placeholder()}
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
        </VStack>
      </Dialog.Body>
      <HStack
        align="center"
        className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
        data-dialog-footer=""
        gap="x3"
        justify="end"
      >
        {mode === "edit" && onCancel ? (
          <Button
            disabled={form.state.isSubmitting}
            onClick={onCancel}
            type="button"
            variant="ghost"
          >
            {m.project_form_cancel()}
          </Button>
        ) : null}
        <Button loading={form.state.isSubmitting} type="submit">
          {mode === "edit" ? m.project_form_update_project() : m.project_form_add_project()}
        </Button>
      </HStack>
    </Box>
  );
}
