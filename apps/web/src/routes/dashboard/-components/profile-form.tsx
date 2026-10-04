import type { CvLink, CvProfile } from "@working-cv/cv-document";
import { DraftNotice, DraftTracker, useEditorDraft, useUnsavedWork } from "./editor-draft";
import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import { arrayMove } from "@dnd-kit/sortable";
import { useForm } from "@tanstack/react-form";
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
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ProfileLinkDialog } from "./profile-link-dialog";
import { MarkdownFieldHeader } from "./markdown-field-header";
import { SortableList } from "./sortable-list";
import { m } from "~/paraglide/messages";

interface LinkWithId extends CvLink {
  _id: number;
}

type LinkEditTarget = { kind: "add" } | { id: number; kind: "edit" } | null;

interface ProfileFormProps {
  idPrefix?: string;
  avatarFallback?: string;
  avatarUrl?: string;
  initial: CvProfile | null;
  onAvatarChange?: (file: File) => Promise<boolean>;
  onAvatarRemove?: () => Promise<boolean>;
  onSave: (data: CvProfile) => Promise<boolean | void>;
}

type ProfileFormValues = {
  address: string;
  bio: string;
  displayName: string;
  headline: string;
  links: LinkWithId[];
  location: string;
  phone: string;
  website: string;
};

const MAX_AVATAR_SOURCE_BYTES = 20 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const rejectAvatarChange = async () => false;
const loadAvatarCropDialog = () => import("./avatar-crop-dialog");
const AvatarCropDialog = lazy(async () => ({
  default: (await loadAvatarCropDialog()).AvatarCropDialog,
}));

export function ProfileForm({
  idPrefix = "",
  avatarFallback = "",
  avatarUrl,
  initial,
  onAvatarChange = rejectAvatarChange,
  onAvatarRemove = rejectAvatarChange,
  onSave,
}: ProfileFormProps) {
  const nextLinkId = useRef(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const linkTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [linkEditTarget, setLinkEditTarget] = useState<LinkEditTarget>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const defaultValues: ProfileFormValues = {
    address: initial?.address ?? "",
    bio: initial?.bio ?? "",
    displayName: initial?.displayName ?? "",
    headline: initial?.headline ?? "",
    links: (initial?.links ?? []).map((link) => ({ ...link, _id: nextLinkId.current++ })),
    location: initial?.location ?? "",
    phone: initial?.phone ?? "",
    website: initial?.website ?? "",
  };
  const draft = useEditorDraft("profile", defaultValues);
  const [values, setValues] = useState(draft.defaultValues);
  nextLinkId.current = Math.max(nextLinkId.current, ...values.links.map((link) => link._id + 1));
  const [saving, setSaving] = useState(false);
  useUnsavedWork("saving:profile", saving);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarCropOpen, setAvatarCropOpen] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSelection, setAvatarSelection] = useState<{
    file: File;
    imageUrl: string;
  } | null>(null);
  const form = useForm({
    defaultValues: draft.defaultValues,
    onSubmit: async ({ value }) => {
      setSaving(true);
      try {
        const saved = await onSave({
          address: value.address || null,
          bio: value.bio || null,
          displayName: value.displayName || null,
          headline: value.headline || null,
          links: value.links.map((link) => omit(link, ["_id"])),
          location: value.location || null,
          phone: value.phone || null,
          website: value.website || null,
        });
        if (saved !== false) draft.saved(value);
      } finally {
        setSaving(false);
      }
    },
  });
  const setValue = useCallback(
    <T extends keyof ProfileFormValues>(field: T, value: ProfileFormValues[T]) => {
      setValues((current) => ({ ...current, [field]: value }));
      form.setFieldValue(field as never, value as never);
    },
    [form],
  );

  const openLinkDialog = useCallback(
    (target: Exclude<LinkEditTarget, null>, trigger: HTMLButtonElement) => {
      linkTriggerRef.current = trigger;
      setLinkEditTarget(target);
      setLinkDialogOpen(true);
    },
    [],
  );

  const closeLinkDialog = useCallback(() => {
    setLinkDialogOpen(false);
  }, []);

  const finishLinkDialogClose = useCallback(() => {
    setLinkEditTarget(null);
    queueMicrotask(() => linkTriggerRef.current?.focus());
  }, []);

  const saveLink = useCallback(
    (target: Exclude<LinkEditTarget, null>, value: CvLink) => {
      const links = form.getFieldValue("links");
      setValue(
        "links",
        target.kind === "add"
          ? [...links, { ...value, _id: nextLinkId.current++ }]
          : links.map((link) => (link._id === target.id ? { ...link, ...value } : link)),
      );
      closeLinkDialog();
    },
    [closeLinkDialog, form, setValue],
  );

  const removeLink = useCallback(
    (index: number) =>
      setValue(
        "links",
        values.links.filter((_, i) => i !== index),
      ),
    [setValue, values.links],
  );

  const reorderLinks = useCallback(
    (fromIndex: number, toIndex: number) =>
      setValue("links", arrayMove(values.links, fromIndex, toIndex)),
    [setValue, values.links],
  );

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
      <DraftTracker values={values} track={draft.track} />
      {draft.notice ? (
        <DraftNotice
          onRestore={
            draft.pendingRecovery
              ? () => {
                  const restored = draft.recover();
                  setValues(restored);
                  form.reset(restored);
                }
              : undefined
          }
          onDiscard={() => {
            const restored = draft.discard();
            setValues(restored);
            form.reset(restored);
          }}
        />
      ) : null}
      <VStack inert={saving || undefined} className="p-dimension-5" gap="x5">
        <HStack align="center" gap="x3">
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
              <span className="text-caption text-text-critical leading-4" role="alert">
                {avatarError}
              </span>
            ) : null}
          </VStack>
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
          <HStack gap="x1">
            {avatarUrl ? (
              <Button
                disabled={avatarBusy}
                onClick={() => {
                  setAvatarError(null);
                  setAvatarBusy(true);
                  void onAvatarRemove().then((succeeded) => {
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
              onFocus={() => void loadAvatarCropDialog()}
              onPointerEnter={() => void loadAvatarCropDialog()}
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
              <TextField
                onChange={(e) => setValue("displayName", e.target.value)}
                stretch
                type="text"
                value={values.displayName}
              />
            </Field.Root>
            <Field.Root controlId={`${idPrefix}headline`}>
              <Field.Label>{m.profile_form_headline()}</Field.Label>
              <TextField
                onChange={(e) => setValue("headline", e.target.value)}
                placeholder={m.profile_form_headline_placeholder()}
                stretch
                type="text"
                value={values.headline}
              />
            </Field.Root>
          </Grid>

          <Field.Root controlId={`${idPrefix}bio`}>
            <MarkdownFieldHeader label={m.profile_form_bio()} />
            <Textarea
              onChange={(e) => setValue("bio", e.target.value)}
              rows={3}
              stretch
              value={values.bio}
            />
          </Field.Root>

          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId={`${idPrefix}phone`}>
              <Field.Label>{m.profile_form_phone()}</Field.Label>
              <TextField
                onChange={(e) => setValue("phone", e.target.value)}
                placeholder={m.profile_form_phone_placeholder()}
                stretch
                type="tel"
                value={values.phone}
              />
            </Field.Root>
            <Field.Root controlId={`${idPrefix}address`}>
              <Field.Label>{m.profile_form_address()}</Field.Label>
              <TextField
                onChange={(e) => setValue("address", e.target.value)}
                placeholder={m.profile_form_address_placeholder()}
                stretch
                type="text"
                value={values.address}
              />
            </Field.Root>
          </Grid>

          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId={`${idPrefix}location`}>
              <Field.Label>{m.profile_form_location()}</Field.Label>
              <TextField
                onChange={(e) => setValue("location", e.target.value)}
                placeholder={m.profile_form_location_placeholder()}
                stretch
                type="text"
                value={values.location}
              />
            </Field.Root>
            <Field.Root controlId={`${idPrefix}website`}>
              <Field.Label>{m.profile_form_website()}</Field.Label>
              <TextField
                onChange={(e) => setValue("website", e.target.value)}
                placeholder={m.profile_form_website_placeholder()}
                stretch
                type="url"
                value={values.website}
              />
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
                onClick={(event) => openLinkDialog({ kind: "add" }, event.currentTarget)}
                size="small"
                type="button"
                variant="outline"
              >
                <Button.Label>{m.profile_form_add_link()}</Button.Label>
              </Button>
            </HStack>
            {values.links.length > 0 ? (
              <SortableList
                items={values.links}
                keyExtractor={(link) => String(link._id)}
                onReorder={reorderLinks}
                renderItem={(link) => {
                  const index = values.links.findIndex((item) => item._id === link._id);
                  return (
                    <HStack
                      align="center"
                      className="group/link min-w-0 flex-1"
                      data-profile-link-row=""
                      gap="x2"
                    >
                      <Button
                        className="h-auto min-w-0 flex-1 justify-start rounded-control px-dimension-2 py-dimension-1 text-left font-normal hover:bg-transparent active:scale-100 active:bg-transparent data-[pressed]:scale-100 data-[pressed]:bg-transparent [&>span]:w-full"
                        onClick={(event) =>
                          openLinkDialog({ id: link._id, kind: "edit" }, event.currentTarget)
                        }
                        size="small"
                        type="button"
                        variant="ghost"
                      >
                        <Button.Label className="min-w-0 text-left">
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
                          onClick={(event) =>
                            openLinkDialog({ id: link._id, kind: "edit" }, event.currentTarget)
                          }
                          size="small"
                          type="button"
                        />
                        <IconButton
                          aria-label={`${m.profile_form_remove()} ${link.label}`}
                          disabled={saving}
                          icon={<CloseIcon />}
                          onClick={() => removeLink(index)}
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
        initial={
          linkEditTarget?.kind === "edit"
            ? values.links.find((link) => link._id === linkEditTarget.id)
            : undefined
        }
        mode={linkEditTarget?.kind === "edit" ? "edit" : "add"}
        onCancel={closeLinkDialog}
        onCloseComplete={finishLinkDialogClose}
        onSave={(value) => {
          if (linkEditTarget) {
            saveLink(linkEditTarget, value);
          }
        }}
        open={linkDialogOpen}
      />
      {avatarSelection ? (
        <Suspense fallback={null}>
          <AvatarCropDialog
            file={avatarSelection.file}
            imageUrl={avatarSelection.imageUrl}
            onCancel={closeAvatarCrop}
            onCloseComplete={finishAvatarCropClose}
            onSave={saveAvatar}
            open={avatarCropOpen}
          />
        </Suspense>
      ) : null}
    </Box>
  );
}
