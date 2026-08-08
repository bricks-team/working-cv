import { useForm } from "@tanstack/react-form";
import { Box, Button, Dialog, Field, TextField, VStack } from "@working-cv/design-system";
import { useEffect } from "react";
import type { CvLink } from "~/lib/types";
import { m } from "~/paraglide/messages";

interface ProfileLinkDialogProps {
  initial?: CvLink;
  mode: "add" | "edit";
  onCancel: () => void;
  onCloseComplete: () => void;
  onSave: (link: CvLink) => void;
  open: boolean;
}

export function ProfileLinkDialog({
  initial,
  mode,
  onCancel,
  onCloseComplete,
  onSave,
  open,
}: ProfileLinkDialogProps) {
  const form = useForm({
    defaultValues: { label: initial?.label ?? "", url: initial?.url ?? "" },
    onSubmit: ({ value }) => onSave({ label: value.label.trim(), url: value.url.trim() }),
  });

  useEffect(() => {
    if (open) form.reset({ label: initial?.label ?? "", url: initial?.url ?? "" });
  }, [form, initial?.label, initial?.url, open]);

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onCloseComplete();
      }}
      open={open}
    >
      <Dialog.Content size="small">
        <Dialog.Close />
        <Box
          as="form"
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <Dialog.Header>
            <Dialog.Title>
              {mode === "add" ? m.profile_form_add_link_title() : m.profile_form_edit_link_title()}
            </Dialog.Title>
            <Dialog.Description>{m.profile_form_link_dialog_description()}</Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <VStack gap="x4">
              <form.Field
                name="label"
                validators={{
                  onSubmit: ({ value }) =>
                    !value.trim() ? m.profile_form_link_label() : undefined,
                }}
              >
                {(field) => (
                  <Field.Root
                    controlId="profile-link-label"
                    invalid={field.state.meta.errors.length > 0}
                    required
                  >
                    <Field.Label>{m.profile_form_link_label()}</Field.Label>
                    <TextField
                      autoFocus
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder={m.profile_form_label_placeholder()}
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
                validators={{
                  onSubmit: ({ value }) => (!value.trim() ? m.profile_form_link_url() : undefined),
                }}
              >
                {(field) => (
                  <Field.Root
                    controlId="profile-link-url"
                    invalid={field.state.meta.errors.length > 0}
                    required
                  >
                    <Field.Label>{m.profile_form_link_url()}</Field.Label>
                    <TextField
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder={m.profile_form_url_placeholder()}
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
          <Dialog.Footer>
            <Button onClick={onCancel} type="button" variant="ghost">
              {m.profile_form_cancel()}
            </Button>
            <Button type="submit">{m.profile_form_save_link()}</Button>
          </Dialog.Footer>
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
}
