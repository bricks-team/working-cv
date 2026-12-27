import { cvContactLocationMaxLength, type CvProfile } from "@working-cv/cv-document";
import { ChangesTracker, useEditorChanges, useUnsavedWork } from "./editor-changes";
import { DashboardDeferredContent } from "./dashboard-deferred-content";
import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import { arrayMove } from "@dnd-kit/sortable";
import { useForm, useStore } from "@tanstack/react-form";
import {
  Avatar,
  Box,
  Button,
  Field,
  Grid,
  HStack,
  IconButton,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { omit } from "es-toolkit";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProfileLinkDialog } from "./profile-link-dialog";
import { CvDescriptionFieldLabel } from "./cv-description-field-label";
import { SortableList } from "./sortable-list";
import { m } from "~/paraglide/messages";

interface ProfileFormProps {
  idPrefix?: string;
  avatarFallback?: string;
  avatarUrl?: string;
  initial: CvProfile | null;
  onAvatarChange?: (file: File) => Promise<boolean>;
  onAvatarRemove?: () => Promise<boolean>;
  onSave: (data: CvProfile) => Promise<boolean | void>;
}

const MAX_AVATAR_SOURCE_BYTES = 20 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const rejectAvatarChange = async () => false;
const loadAvatarCropDialog = async () => ({
  default: (await import("./avatar-crop-dialog")).AvatarCropDialog,
});

function prepareAvatarCropDialog() {
  void loadAvatarCropDialog().catch(() => undefined);
}

export function ProfileForm({
  idPrefix = "",
  avatarFallback = "",
  avatarUrl,
  initial,
  onAvatarChange = rejectAvatarChange,
  onAvatarRemove = rejectAvatarChange,
  onSave,
}: ProfileFormProps) {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const avatarTrigger = useRef<HTMLButtonElement>(null);
  const [linkDialog, setLinkDialog] = useState<{
    session: number;
    open: boolean;
    linkId?: number;
    trigger: HTMLButtonElement;
  } | null>(null);
  const changes = useEditorChanges("profile", {
    bio: initial?.bio ?? "",
    displayName: initial?.displayName ?? "",
    email: initial?.email ?? "",
    headline: initial?.headline ?? "",
    links: (initial?.links ?? []).map((link, index) => ({ ...link, _id: index })),
    contactLocation: initial?.contactLocation ?? "",
    phone: initial?.phone ?? "",
    website: initial?.website ?? "",
  });
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarCropOpen, setAvatarCropOpen] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSelection, setAvatarSelection] = useState<{
    file: File;
    imageUrl: string;
  } | null>(null);
  const form = useForm({
    defaultValues: changes.defaultValues,
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        contactLocation: value.contactLocation.trim() || null,
        email: value.email.trim() || null,
        bio: value.bio || null,
        displayName: value.displayName || null,
        headline: value.headline || null,
        links: value.links.map((link) => omit(link, ["_id"])),
        phone: value.phone || null,
        website: value.website || null,
      });
      if (saved !== false) changes.saved(value);
    },
  });
  const profileLinks = useStore(form.store, (state) => state.values.links);
  const saving = useStore(form.store, (state) => state.isSubmitting);
  useUnsavedWork("saving:profile", saving || avatarBusy);

  function openLinkDialog(trigger: HTMLButtonElement, linkId?: number) {
    setLinkDialog((previous) => ({
      session: (previous?.session ?? 0) + 1,
      open: true,
      linkId,
      trigger,
    }));
  }

  useEffect(
    () => () => {
      if (avatarSelection) URL.revokeObjectURL(avatarSelection.imageUrl);
    },
    [avatarSelection],
  );

  const closeAvatarCrop = useCallback(() => setAvatarCropOpen(false), []);
  const finishAvatarCropClose = useCallback(() => setAvatarSelection(null), []);

  const saveAvatar = useCallback(
    async (file: File) => {
      setAvatarError(null);
      setAvatarBusy(true);
      try {
        const succeeded = await onAvatarChange(file);
        if (!succeeded) setAvatarError(m.profile_form_avatar_upload_error());
        return succeeded;
      } finally {
        setAvatarBusy(false);
      }
    },
    [onAvatarChange],
  );

  return (
    <Box
      aria-busy={saving || undefined}
      as="form"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => state.values}>
        {(values) => <ChangesTracker values={values} track={changes.track} />}
      </form.Subscribe>
      <VStack inert={saving || undefined} className="p-dimension-5" gap="x5">
        <HStack align="center" gap="x3" wrap="wrap">
          <HStack align="center" className="min-w-0 flex-auto" gap="x3">
            <Avatar className="ring-1 ring-stroke-neutral-muted" size="40">
              {avatarUrl ? <Avatar.Image alt={m.profile_form_avatar()} src={avatarUrl} /> : null}
              <Avatar.Fallback>{avatarFallback.charAt(0).toUpperCase()}</Avatar.Fallback>
            </Avatar>
            <VStack className="min-w-0 flex-1" gap="x1">
              <span className="font-medium text-body-small text-text-primary leading-5">
                {m.profile_form_avatar()}
              </span>
              <span className="text-caption text-text-tertiary leading-4">
                {m.profile_form_avatar_description()}
              </span>
              {avatarError ? (
                <span className="text-caption text-foreground-critical leading-4" role="alert">
                  {avatarError}
                </span>
              ) : null}
            </VStack>
          </HStack>
          <input
            accept="image/png,image/jpeg,image/webp"
            aria-hidden="true"
            className="sr-only"
            data-avatar-file-input=""
            disabled={avatarBusy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (!AVATAR_TYPES.has(file.type)) {
                setAvatarError(m.profile_form_avatar_type_error());
                return;
              }
              if (file.size > MAX_AVATAR_SOURCE_BYTES) {
                setAvatarError(m.profile_form_avatar_size_error());
                return;
              }
              setAvatarError(null);
              setAvatarSelection({ file, imageUrl: URL.createObjectURL(file) });
              setAvatarCropOpen(true);
            }}
            ref={avatarInputRef}
            tabIndex={-1}
            type="file"
          />
          <HStack className="ml-auto" gap="x1" justify="end" wrap="wrap">
            {avatarUrl ? (
              <Button
                disabled={avatarBusy}
                onClick={() => {
                  setAvatarError(null);
                  setAvatarBusy(true);
                  void onAvatarRemove()
                    .catch(() => false)
                    .then((succeeded) => {
                      if (!succeeded) setAvatarError(m.profile_form_avatar_remove_error());
                      setAvatarBusy(false);
                    });
                }}
                size="small"
                type="button"
                variant="ghost"
              >
                {m.profile_form_avatar_remove()}
              </Button>
            ) : null}
            <Button
              disabled={avatarBusy}
              loading={avatarBusy}
              onClick={() => avatarInputRef.current?.click()}
              onFocus={prepareAvatarCropDialog}
              onPointerEnter={prepareAvatarCropDialog}
              ref={avatarTrigger}
              size="small"
              type="button"
              variant="outline"
            >
              {avatarUrl ? m.profile_form_avatar_change() : m.profile_form_avatar_choose()}
            </Button>
          </HStack>
        </HStack>

        <Box className="border-border border-t" />
        <VStack gap="x4">
          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId={`${idPrefix}displayName`}>
              <Field.Label>{m.profile_form_display_name()}</Field.Label>
              <form.Field name="displayName">
                {(field) => (
                  <TextField
                    onChange={(e) => field.handleChange(e.target.value)}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </Field.Root>
            <Field.Root controlId={`${idPrefix}headline`}>
              <Field.Label>{m.profile_form_headline()}</Field.Label>
              <form.Field name="headline">
                {(field) => (
                  <TextField
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={m.profile_form_headline_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </Field.Root>
          </Grid>

          <Field.Root controlId={`${idPrefix}bio`}>
            <CvDescriptionFieldLabel label={m.profile_form_bio()} section="profile" />
            <form.Field name="bio">
              {(field) => (
                <Textarea
                  onChange={(e) => field.handleChange(e.target.value)}
                  rows={3}
                  stretch
                  value={field.state.value}
                />
              )}
            </form.Field>
          </Field.Root>

          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId={`${idPrefix}phone`}>
              <Field.Label>{m.profile_form_phone()}</Field.Label>
              <form.Field name="phone">
                {(field) => (
                  <TextField
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={m.profile_form_phone_placeholder()}
                    stretch
                    type="tel"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </Field.Root>
            <Field.Root controlId={`${idPrefix}email`}>
              <Field.Label>{m.profile_form_email()}</Field.Label>
              <form.Field name="email">
                {(field) => (
                  <TextField
                    aria-describedby={`${idPrefix}email-description`}
                    autoComplete="off"
                    maxLength={254}
                    onChange={(event) => field.handleChange(event.target.value)}
                    stretch
                    type="email"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <Field.Footer>
                <Field.Description id={`${idPrefix}email-description`}>
                  {m.profile_form_email_description()}
                </Field.Description>
              </Field.Footer>
            </Field.Root>
          </Grid>

          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId={`${idPrefix}contactLocation`}>
              <Field.Label>{m.profile_form_location()}</Field.Label>
              <form.Field name="contactLocation">
                {(field) => (
                  <TextField
                    maxLength={cvContactLocationMaxLength}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={m.profile_form_location_placeholder()}
                    stretch
                    type="text"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </Field.Root>
            <Field.Root controlId={`${idPrefix}website`}>
              <Field.Label>{m.profile_form_website()}</Field.Label>
              <form.Field name="website">
                {(field) => (
                  <TextField
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder={m.profile_form_website_placeholder()}
                    stretch
                    type="url"
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </Field.Root>
          </Grid>
        </VStack>

        <Box className="border-border border-t pt-dimension-5">
          <VStack
            aria-labelledby={`${idPrefix}links-heading`}
            className="min-w-0"
            as="fieldset"
            gap="x3"
          >
            <HStack align="center" justify="between">
              <span
                className="font-medium text-sm text-text-primary"
                id={`${idPrefix}links-heading`}
              >
                {m.profile_form_links()}
              </span>
              <Button
                disabled={saving}
                prefix={<PlusIcon />}
                onClick={(event) => openLinkDialog(event.currentTarget)}
                size="small"
                type="button"
                variant="outline"
              >
                <Button.Label>{m.profile_form_add_link()}</Button.Label>
              </Button>
            </HStack>
            {profileLinks.length > 0 ? (
              <SortableList
                items={profileLinks}
                keyExtractor={(link) => String(link._id)}
                onReorder={(from, to) =>
                  form.setFieldValue("links", (links) => arrayMove(links, from, to))
                }
                renderItem={(link) => {
                  return (
                    <HStack
                      align="center"
                      className="group/link min-w-0 flex-1"
                      data-profile-link-row=""
                      gap="x2"
                    >
                      <Button
                        static
                        className="h-auto min-w-0 flex-1 justify-start rounded-control px-dimension-1 py-dimension-1 text-left font-normal hover:bg-transparent active:bg-transparent data-[pressed]:bg-transparent sm:px-dimension-2 [&>span]:w-full [&>span>span]:w-full"
                        onClick={(event) => openLinkDialog(event.currentTarget, link._id)}
                        size="small"
                        type="button"
                        variant="ghost"
                      >
                        <Button.Label className="grid grid-cols-1 gap-dimension-1 text-left">
                          <span className="block truncate font-medium text-body-small text-text-primary leading-5">
                            {link.label}
                          </span>
                          <span className="block truncate text-caption text-text-tertiary leading-4">
                            {link.url}
                          </span>
                        </Button.Label>
                      </Button>
                      <HStack
                        className="shrink-0 opacity-100 transition-opacity duration-fast ease-easing-standard motion-reduce:transition-none sm:opacity-50 sm:group-hover/link:opacity-100 sm:group-focus-within/link:opacity-100"
                        gap="x1"
                      >
                        <IconButton
                          aria-label={`${m.profile_form_edit_link()} ${link.label}`}
                          disabled={saving}
                          icon={<PencilIcon />}
                          onClick={(event) => openLinkDialog(event.currentTarget, link._id)}
                          size="small"
                          type="button"
                        />
                        <IconButton
                          aria-label={`${m.profile_form_remove()} ${link.label}`}
                          disabled={saving}
                          icon={<CloseIcon />}
                          onClick={() =>
                            form.setFieldValue("links", (links) =>
                              links.filter(({ _id }) => _id !== link._id),
                            )
                          }
                          size="small"
                          type="button"
                          variant="ghost"
                        />
                      </HStack>
                    </HStack>
                  );
                }}
              />
            ) : null}
          </VStack>
        </Box>
      </VStack>

      <HStack
        className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
        data-dialog-footer=""
        justify="end"
      >
        <Button loading={saving} type="submit">
          {m.profile_form_save_profile()}
        </Button>
      </HStack>

      <ProfileLinkDialog
        key={linkDialog?.session}
        initial={profileLinks.find((link) => link._id === linkDialog?.linkId)}
        mode={linkDialog?.linkId === undefined ? "add" : "edit"}
        open={linkDialog?.open ?? false}
        onClose={() => setLinkDialog((current) => current && { ...current, open: false })}
        onSave={(value) => {
          if (!linkDialog) return;
          form.setFieldValue("links", (links) =>
            linkDialog.linkId === undefined
              ? [...links, { ...value, _id: Math.max(-1, ...links.map((link) => link._id)) + 1 }]
              : links.map((link) =>
                  link._id === linkDialog.linkId ? { ...link, ...value } : link,
                ),
          );
        }}
        trigger={linkDialog?.trigger}
      />
      {avatarSelection ? (
        <DashboardDeferredContent
          key={avatarSelection.imageUrl}
          load={loadAvatarCropDialog}
          fallbackDialog={{
            open: avatarCropOpen,
            title: m.profile_form_avatar_crop_title(),
            cancelLabel: m.profile_form_cancel(),
            finalFocus: avatarTrigger,
          }}
          onCancel={() => {
            closeAvatarCrop();
            finishAvatarCropClose();
          }}
          componentProps={{
            file: avatarSelection.file,
            finalFocus: avatarTrigger,
            imageUrl: avatarSelection.imageUrl,
            onCancel: closeAvatarCrop,
            onCloseComplete: finishAvatarCropClose,
            onSave: saveAvatar,
            open: avatarCropOpen,
          }}
        />
      ) : null}
    </Box>
  );
}
