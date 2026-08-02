"use client";

import { CloseIcon, PencilIcon, PlusIcon } from "@working-cv/icon";
import { useForm } from "@tanstack/react-form";
import {
  Box,
  Button,
  Field,
  Grid,
  HStack,
  IconButton,
  Switch,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { omit } from "es-toolkit";
import { useCallback, useRef, useState } from "react";

import type { CvLink, ProfileData } from "~/lib/types";
import { ProfileLinkDialog } from "./profile-link-dialog";
import { TagPickerField } from "./tag-picker-field";
import { skillCandidates } from "~/i18n/constants";
import { m } from "~/paraglide/messages";

interface LinkWithId extends CvLink {
  _id: number;
}

type LinkEditTarget = { kind: "add" } | { id: number; kind: "edit" } | null;

interface ProfileFormProps {
  initial: ProfileData | null;
  onPublicationChange?: (published: boolean) => Promise<boolean | void>;
  onSave: (data: Omit<ProfileData, "positionOrder" | "projectOrder">) => Promise<boolean | void>;
  onUsernameChange?: (username: string) => Promise<boolean | void>;
  published?: boolean;
  username?: string;
}

type ProfileFormValues = {
  bio: string;
  displayName: string;
  headline: string;
  links: LinkWithId[];
  location: string;
  skills: string[];
  username: string;
  website: string;
};

export function ProfileForm({
  initial,
  onPublicationChange,
  onSave,
  onUsernameChange,
  published = false,
  username: initialUsername = "",
}: ProfileFormProps) {
  const nextLinkId = useRef(0);
  const linkTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [changingUsername, setChangingUsername] = useState(false);
  const [isPublished, setIsPublished] = useState(published);
  const [linkEditTarget, setLinkEditTarget] = useState<LinkEditTarget>(null);
  const defaultValues: ProfileFormValues = {
    bio: initial?.bio ?? "",
    displayName: initial?.displayName ?? "",
    headline: initial?.headline ?? "",
    links: (initial?.links ?? []).map((link) => ({ ...link, _id: nextLinkId.current++ })),
    location: initial?.location ?? "",
    skills: initial?.skills ?? [],
    username: initialUsername,
    website: initial?.website ?? "",
  };
  const [values, setValues] = useState(defaultValues);
  const [saving, setSaving] = useState(false);
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      setSaving(true);
      try {
        await onSave({
          bio: value.bio || null,
          displayName: value.displayName || null,
          headline: value.headline || null,
          links: value.links.map((link) => omit(link, ["_id"])),
          location: value.location || null,
          skills: value.skills,
          website: value.website || null,
        });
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
    },
    [],
  );

  const closeLinkDialog = useCallback(() => {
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

  const updateUsername = useCallback(async () => {
    if (!onUsernameChange) return;
    setChangingUsername(true);
    try {
      const updated = await onUsernameChange(values.username);
      if (updated === false) {
        setValue("username", initialUsername);
      }
    } finally {
      setChangingUsername(false);
    }
  }, [initialUsername, onUsernameChange, setValue, values.username]);

  const updatePublication = useCallback(
    async (nextPublished: boolean) => {
      if (!onPublicationChange) return;
      const updated = await onPublicationChange(nextPublished);
      if (updated !== false) {
        setIsPublished(nextPublished);
      }
    },
    [onPublicationChange],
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
      <VStack className="p-5" gap="x5">
        <Box className="border-border border-b pb-5">
          <VStack gap="x4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-label font-medium">{m.profile_form_public_visibility()}</p>
                <p className="mt-1 text-body-small text-foreground-neutral-subtle">
                  {m.profile_form_public_visibility_description()}
                </p>
              </div>
              <Switch
                aria-label={m.profile_form_public_visibility()}
                checked={isPublished}
                disabled={!onPublicationChange}
                onCheckedChange={(checked) => void updatePublication(checked)}
              />
            </div>
            <Field.Root controlId="username">
              <Field.Label>{m.profile_form_username()}</Field.Label>
              <div className="flex gap-2">
                <TextField
                  onChange={(event) => setValue("username", event.target.value)}
                  stretch
                  value={values.username}
                />
                <Button
                  disabled={
                    !onUsernameChange || changingUsername || values.username === initialUsername
                  }
                  loading={changingUsername}
                  onClick={() => void updateUsername()}
                  type="button"
                  variant="outline"
                >
                  {m.profile_form_save_username()}
                </Button>
              </div>
              <Field.Footer>
                <Field.Description>
                  {m.profile_form_public_url({ username: values.username || "username" })}
                </Field.Description>
              </Field.Footer>
            </Field.Root>
          </VStack>
        </Box>
        <VStack gap="x4">
          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId="displayName">
              <Field.Label>{m.profile_form_display_name()}</Field.Label>
              <TextField
                onChange={(e) => setValue("displayName", e.target.value)}
                placeholder={m.profile_form_display_name_placeholder()}
                stretch
                type="text"
                value={values.displayName}
              />
            </Field.Root>
            <Field.Root controlId="headline">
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

          <Field.Root controlId="bio">
            <Field.Label>{m.profile_form_bio()}</Field.Label>
            <Textarea
              onChange={(e) => setValue("bio", e.target.value)}
              placeholder={m.profile_form_bio_placeholder()}
              rows={3}
              stretch
              value={values.bio}
            />
          </Field.Root>

          <Grid className="sm:grid-cols-2" gap="x4">
            <Field.Root controlId="location">
              <Field.Label>{m.profile_form_location()}</Field.Label>
              <TextField
                onChange={(e) => setValue("location", e.target.value)}
                placeholder={m.profile_form_location_placeholder()}
                stretch
                type="text"
                value={values.location}
              />
            </Field.Root>
            <Field.Root controlId="website">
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

        <Box className="border-border border-t pt-5">
          <Field.Root controlId="skills">
            <Field.Label>{m.profile_form_skills()}</Field.Label>
            <TagPickerField
              ariaLabel={m.profile_form_skills()}
              candidates={[...skillCandidates]}
              onValueChange={(nextSkills) => setValue("skills", nextSkills)}
              placeholder={m.profile_form_skills_placeholder()}
              value={values.skills}
            />
          </Field.Root>
        </Box>

        <Box className="border-border border-t pt-5">
          <VStack aria-labelledby="links-heading" className="min-w-0" as="fieldset" gap="x3">
            <HStack align="center" justify="between">
              <span className="font-medium text-sm text-text-primary" id="links-heading">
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
              <Box className="overflow-hidden rounded-container border border-border bg-surface">
                {values.links.map((link, i) => (
                  <HStack
                    align="center"
                    className="border-border border-b px-3 py-2 last:border-b-0"
                    gap="x3"
                    key={link._id}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-sm text-text-primary leading-5">
                        {link.label}
                      </p>
                      <p className="truncate text-text-tertiary text-xs leading-4">{link.url}</p>
                    </div>
                    <HStack className="shrink-0" gap="x1">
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
                        onClick={() => removeLink(i)}
                        size="small"
                        type="button"
                        variant="ghost"
                      />
                    </HStack>
                  </HStack>
                ))}
              </Box>
            ) : null}
          </VStack>
        </Box>
      </VStack>

      <HStack
        className="border-border border-t bg-surface-subtle px-5 py-4"
        data-dialog-footer=""
        justify="end"
      >
        <Button loading={saving} type="submit">
          {m.profile_form_save_profile()}
        </Button>
      </HStack>

      <ProfileLinkDialog
        key={
          linkEditTarget
            ? `${linkEditTarget.kind}-${linkEditTarget.kind === "edit" ? linkEditTarget.id : "new"}`
            : "closed"
        }
        initial={
          linkEditTarget?.kind === "edit"
            ? values.links.find((link) => link._id === linkEditTarget.id)
            : undefined
        }
        mode={linkEditTarget?.kind === "edit" ? "edit" : "add"}
        onCancel={closeLinkDialog}
        onSave={(value) => {
          if (linkEditTarget) {
            saveLink(linkEditTarget, value);
          }
        }}
        open={linkEditTarget !== null}
      />
    </Box>
  );
}
