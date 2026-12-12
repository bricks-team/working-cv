import type { CvLink } from "@working-cv/cv-document";
import { useForm, useStore } from "@tanstack/react-form";
import { Box, Button, Dialog, Field, TextField, VStack } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";
import { useUnsavedWork } from "./editor-changes";

interface ProfileLinkDialogProps {
  initial?: CvLink;
  mode: "add" | "edit";
  onClose: () => void;
  open: boolean;
  onSave: (link: CvLink) => void;
  trigger?: HTMLButtonElement;
}

export function ProfileLinkDialog({
  initial,
  mode,
  onClose,
  open,
  onSave,
  trigger,
}: ProfileLinkDialogProps) {
  const title = mode === "add" ? m.profile_form_add_link_title() : m.profile_form_edit_link_title();
  const form = useForm({
    defaultValues: { label: initial?.label ?? "", url: initial?.url ?? "" },
    onSubmit: ({ value }) => {
      onSave({ label: value.label.trim(), url: value.url.trim() });
      onClose();
    },
  });
  const dirty = useStore(form.store, (state) => state.isDirty);
  useUnsavedWork("profile-link", open && dirty);

  const dismiss = () => {
    if (!dirty || window.confirm(m.dashboard_unsaved_link_confirm())) onClose();
  };

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen) dismiss();
      }}
      open={open}
    >
      <Dialog.Content finalFocus={() => trigger ?? true} size="small">
        <Dialog.Close aria-label={m.accessibility_dialog_close({ title })} />
        <Box
          as="form"
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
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
            <Button onClick={dismiss} type="button" variant="ghost">
              {m.profile_form_cancel()}
            </Button>
            <Button type="submit">{m.profile_form_save_link()}</Button>
          </Dialog.Footer>
        </Box>
      </Dialog.Content>
    </Dialog.Root>
  );
}
