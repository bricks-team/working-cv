"use client";

import { useForm } from "@tanstack/react-form";
import { Box, Button, Dialog, Field, HStack, TextField, VStack } from "@working-cv/design-system";
import { useTranslations } from "~/lib/i18n";
import { useEffect, useState } from "react";
import type { CvLink } from "~/lib/types";

interface ProfileLinkDialogProps {
  initial?: CvLink;
  mode: "add" | "edit";
  onCancel: () => void;
  onSave: (link: CvLink) => void;
  open: boolean;
}

export function ProfileLinkDialog({
  initial,
  mode,
  onCancel,
  onSave,
  open,
}: ProfileLinkDialogProps) {
  const t = useTranslations("profileForm");
  const [entered, setEntered] = useState(false);
  const form = useForm({
    defaultValues: { label: initial?.label ?? "", url: initial?.url ?? "" },
    onSubmit: ({ value }) => onSave({ label: value.label.trim(), url: value.url.trim() }),
  });

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
      open={open}
    >
      <Dialog.Content
        size="small"
        style={{ opacity: entered ? 1 : 0, transition: "opacity 120ms ease" }}
      >
        <Dialog.Close />
        <Box
          as="form"
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <Dialog.Body className="p-5">
            <Dialog.Title>{t(mode === "add" ? "addLinkTitle" : "editLinkTitle")}</Dialog.Title>
            <Dialog.Description>{t("linkDialogDescription")}</Dialog.Description>
            <VStack className="mt-5" gap="x4">
              <form.Field
                name="label"
                validators={{
                  onSubmit: ({ value }) => (!value.trim() ? t("linkLabel") : undefined),
                }}
              >
                {(field) => (
                  <Field.Root
                    controlId="profile-link-label"
                    invalid={field.state.meta.errors.length > 0}
                    required
                  >
                    <Field.Label>{t("linkLabel")}</Field.Label>
                    <TextField
                      autoFocus
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder={t("labelPlaceholder")}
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
                name="url"
                validators={{ onSubmit: ({ value }) => (!value.trim() ? t("linkUrl") : undefined) }}
              >
                {(field) => (
                  <Field.Root
                    controlId="profile-link-url"
                    invalid={field.state.meta.errors.length > 0}
                    required
                  >
                    <Field.Label>{t("linkUrl")}</Field.Label>
                    <TextField
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder={t("urlPlaceholder")}
                      stretch
                      type="url"
                      value={field.state.value}
                    />
                    {field.state.meta.errors[0] ? (
                      <Field.Error>{field.state.meta.errors[0]}</Field.Error>
                    ) : null}
                  </Field.Root>
                )}
              </form.Field>
            </VStack>
          </Dialog.Body>
          <HStack
            align="center"
            className="border-border border-t bg-surface-subtle px-5 py-4"
            data-dialog-footer=""
            gap="x2"
            justify="end"
          >
            <Button onClick={onCancel} type="button" variant="ghost">
              {t("cancel")}
            </Button>
            <Button type="submit">{t("saveLink")}</Button>
          </HStack>
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
}
