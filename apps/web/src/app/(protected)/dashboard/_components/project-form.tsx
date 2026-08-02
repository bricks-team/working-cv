"use client";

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
import { useTranslations } from "~/lib/i18n";
import type { ProjectData } from "~/lib/types";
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
  const t = useTranslations("projectForm");
  const tagCandidates = t
    .raw<string[]>("tagCandidates")
    .filter((candidate): candidate is string => typeof candidate === "string");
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
        <VStack className="p-5" gap="x5">
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="title"
              validators={{ onSubmit: ({ value }) => (!value.trim() ? t("title") : undefined) }}
            >
              {(field) => (
                <Field.Root controlId="title" invalid={field.state.meta.errors.length > 0} required>
                  <Field.Label>{t("title")}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={t("titlePlaceholder")}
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
                  <Field.Label>{t("period")}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={t("periodPlaceholder")}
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
                  <Field.Label>{t("kind")}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={t("kindPlaceholder")}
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
                  <Field.Label>{t("url")}</Field.Label>
                  <TextField
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={t("urlPlaceholder")}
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
                <Field.Label>{t("description")}</Field.Label>
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={t("descriptionPlaceholder")}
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
                <Field.Label>{t("tags")}</Field.Label>
                <TagPickerField
                  ariaLabel={t("tags")}
                  candidates={tagCandidates}
                  onValueChange={field.handleChange}
                  placeholder={t("tagsPlaceholder")}
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
        </VStack>
      </Dialog.Body>
      <HStack
        align="center"
        className="border-border border-t bg-surface-subtle px-5 py-4"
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
            {t("cancel")}
          </Button>
        ) : null}
        <Button loading={form.state.isSubmitting} type="submit">
          {t(mode === "edit" ? "updateProject" : "addProject")}
        </Button>
      </HStack>
    </Box>
  );
}
