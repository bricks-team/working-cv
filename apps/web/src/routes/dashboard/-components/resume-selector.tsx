import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { cvResumeLimit, cvResumeNameMaxLength } from "@working-cv/cv-document";
import {
  Button,
  Callout,
  Dialog,
  Field,
  Menu,
  SideNavigation,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { FileTextFilledIcon, PlusIcon, SelectorIcon } from "@working-cv/icon";
import { useId, useRef, useState } from "react";
import { useMutation } from "react-relay";
import CreateMutation, {
  type ResumeSelectorCreateMutation,
} from "~/__generated__/ResumeSelectorCreateMutation.graphql";
import { useLeaveGuard, useUnsavedWork } from "./editor-changes";
import { routes } from "~/constants/routes";
import { isConflict } from "~/lib/relay/is-conflict";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { trackMutation } from "~/lib/telemetry";

const workspaceRoute = getRouteApi("/_workspace");

export interface ResumeSelectorData {
  readonly currentName?: string;
  readonly resumes: ReadonlyArray<{ readonly id: string; readonly name: string }>;
  readonly revision: number | null;
}

export function ResumeSelector({
  data,
  onCreate,
  onNavigate,
}: {
  readonly data?: ResumeSelectorData;
  readonly onCreate: () => void;
  readonly onNavigate?: () => void;
}) {
  const { resume } = workspaceRoute.useSearch();
  const navigate = useNavigate();
  const label = data?.currentName ?? m.workspace_resume_select();
  const atLimit = (data?.resumes.length ?? 0) >= cvResumeLimit;
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={!data}
        render={
          <SideNavigation.Item
            aria-label={m.workspace_resume_switch({ name: label })}
            title={label}
          />
        }
      >
        <SideNavigation.ItemPrefixIcon svg={<FileTextFilledIcon />} />
        <SideNavigation.ItemLabel className="text-foreground-neutral">
          {label}
        </SideNavigation.ItemLabel>
        <SideNavigation.ItemSuffixIcon svg={<SelectorIcon />} />
      </Menu.Trigger>
      <Menu.Content
        align="start"
        className="w-[var(--anchor-width)] min-w-52 overscroll-contain"
        matchReferenceWidth
      >
        <Menu.RadioGroup
          value={resume ?? ""}
          onValueChange={(value: string) => {
            if (value === (resume ?? "")) return;
            void navigate({
              to: ".",
              search: (previous) => ({ ...previous, resume: value || undefined }),
            });
            onNavigate?.();
          }}
        >
          <Menu.RadioItem closeOnClick value="">
            {m.workspace_resume_default()}
          </Menu.RadioItem>
          {data?.resumes.map(({ id, name }) => (
            <Menu.RadioItem closeOnClick key={id} value={id}>
              <span className="min-w-0 wrap-anywhere">{name}</span>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
        <Menu.Separator />
        <Menu.Item disabled={!data || atLimit} onClick={onCreate} prefix={<PlusIcon />}>
          {atLimit
            ? m.workspace_resume_limit({ count: cvResumeLimit })
            : m.workspace_resume_create()}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

export function CreateResumeDialog({
  id: initialId,
  open,
  sourceName,
  revision,
  onClose,
}: {
  readonly id: string | null;
  readonly open: boolean;
  readonly sourceName?: string;
  readonly revision: number | null;
  readonly onClose: () => void;
}) {
  const { resume: sourceId } = workspaceRoute.useSearch();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const attempt = useRef<{ id: string; signature: string } | null>(null);
  const [create, pending] = useMutation<ResumeSelectorCreateMutation>(CreateMutation);
  useUnsavedWork("saving:resume-create", pending);
  const confirmLeave = useLeaveGuard();
  const controlId = useId();
  const copySource = revision === null ? undefined : sourceName;
  function submit(copy: boolean) {
    if (!initialId || !name.trim() || pending || (copy && revision === null) || !confirmLeave())
      return;
    setError(null);
    const input = {
      name: name.trim(),
      locale: getLocale(),
      copyFromId: copy ? (sourceId ?? null) : null,
      expectedRevision: copy ? revision : null,
    };
    const signature = JSON.stringify(input);
    if (attempt.current?.signature !== signature)
      attempt.current = { id: attempt.current ? crypto.randomUUID() : initialId, signature };
    const { id } = attempt.current;
    create({
      variables: { id, ...input },
      onCompleted: (response, errors) => {
        if (
          errors?.length ||
          !response.saveCvVariant?.savedVersions.some((entry) => entry.id === id)
        ) {
          setError(
            errors?.some(isConflict)
              ? m.dashboard_save_conflict()
              : m.workspace_resume_create_failed(),
          );
          return;
        }
        trackMutation("dashboard.resume.create");
        onClose();
        void navigate({ to: routes.dashboard, search: { resume: id }, ignoreBlocker: true });
      },
      onError: () => setError(m.workspace_resume_create_failed()),
    });
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !pending) onClose();
      }}
    >
      <Dialog.Content size="small">
        <Dialog.Header>
          <Dialog.Title>{m.workspace_resume_create()}</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x4">
            <Dialog.Description className="mt-0 break-words">
              {copySource
                ? m.workspace_resume_copy_prompt({ name: copySource })
                : m.workspace_resume_missing()}
            </Dialog.Description>
            <Field.Root controlId={controlId}>
              <Field.Label>{m.workspace_resume_name()}</Field.Label>
              <TextField
                disabled={pending}
                maxLength={cvResumeNameMaxLength}
                required
                stretch
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field.Root>
            {error ? (
              <Callout tone="critical" role="alert">
                {error}
              </Callout>
            ) : null}
          </VStack>
        </Dialog.Body>
        <Dialog.Close aria-label={m.dashboard_confirm_cancel()} disabled={pending} />
        <Dialog.Footer className="flex-wrap">
          <Button
            className="disabled:text-foreground-muted"
            disabled={pending || !name.trim()}
            variant="outline"
            onClick={() => submit(false)}
          >
            {m.workspace_resume_blank()}
          </Button>
          {copySource ? (
            <Button
              className="disabled:bg-foreground-neutral/5 disabled:text-foreground-muted"
              disabled={pending || !name.trim()}
              onClick={() => submit(true)}
            >
              {m.workspace_resume_copy()}
            </Button>
          ) : null}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
