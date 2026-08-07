import { useForm } from "@tanstack/react-form";
import { Box, Button, Dialog, Field, HStack, TextField, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import type { CvLink } from "~/lib/types";
import { m } from "~/paraglide/messages";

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
        className={
          entered
            ? "opacity-100 transition-opacity duration-fast ease-easing-standard"
            : "opacity-0 transition-opacity duration-fast ease-easing-standard"
        }
        size="small"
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
          <Dialog.Body className="p-dimension-5">
            <Dialog.Title>
              {mode === "add" ? m.profile_form_add_link_title() : m.profile_form_edit_link_title()}
            </Dialog.Title>
            <Dialog.Description>{m.profile_form_link_dialog_description()}</Dialog.Description>
            <VStack className="mt-dimension-5" gap="x4">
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
          <HStack
            align="center"
            className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
            data-dialog-footer=""
            gap="x2"
            justify="end"
          >
            <Button onClick={onCancel} type="button" variant="ghost">
              {m.profile_form_cancel()}
            </Button>
            <Button type="submit">{m.profile_form_save_link()}</Button>
          </HStack>
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
}
