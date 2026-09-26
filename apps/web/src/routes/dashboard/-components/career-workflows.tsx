import { cvPdfOptionsSchema, parseCvDocument, type CvDocument } from "@working-cv/cv-document";
import { useEffect, useId, useRef, useState } from "react";
import {
  Button,
  Callout,
  ChipTab,
  Field,
  HStack,
  Select,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { fetchQuery, useFragment, useMutation, useRelayEnvironment } from "react-relay";
import type { MutationParameters } from "relay-runtime";
import CareerFragment from "~/__generated__/CareerWorkflows_viewer.graphql";
import type { CareerWorkflows_viewer$key } from "~/__generated__/CareerWorkflows_viewer.graphql";
import RevisionQuery from "~/__generated__/CareerWorkflowsRevisionQuery.graphql";
import CurrentDocumentQuery from "~/__generated__/CareerWorkflowsCurrentDocumentQuery.graphql";
import type { CareerWorkflowsCurrentDocumentQuery } from "~/__generated__/CareerWorkflowsCurrentDocumentQuery.graphql";
import type { CareerWorkflowsRevisionQuery } from "~/__generated__/CareerWorkflowsRevisionQuery.graphql";
import VariantQuery from "~/__generated__/CareerWorkflowsVariantQuery.graphql";
import type { CareerWorkflowsVariantQuery } from "~/__generated__/CareerWorkflowsVariantQuery.graphql";
import RestoreMutation from "~/__generated__/CareerWorkflowsRestoreMutation.graphql";
import type { CareerWorkflowsRestoreMutation } from "~/__generated__/CareerWorkflowsRestoreMutation.graphql";
import SaveMutation from "~/__generated__/CareerWorkflowsSaveVariantMutation.graphql";
import type { CareerWorkflowsSaveVariantMutation } from "~/__generated__/CareerWorkflowsSaveVariantMutation.graphql";
import ApplyMutation from "~/__generated__/CareerWorkflowsApplyVariantMutation.graphql";
import type { CareerWorkflowsApplyVariantMutation } from "~/__generated__/CareerWorkflowsApplyVariantMutation.graphql";
import DeleteMutation from "~/__generated__/CareerWorkflowsDeleteVariantMutation.graphql";
import type { CareerWorkflowsDeleteVariantMutation } from "~/__generated__/CareerWorkflowsDeleteVariantMutation.graphql";
import RevokeMutation from "~/__generated__/CareerWorkflowsRevokeConnectionMutation.graphql";
import type { CareerWorkflowsRevokeConnectionMutation } from "~/__generated__/CareerWorkflowsRevokeConnectionMutation.graphql";
import ImportMutation from "~/__generated__/CareerWorkflowsImportBackupMutation.graphql";
import type { CareerWorkflowsImportBackupMutation } from "~/__generated__/CareerWorkflowsImportBackupMutation.graphql";
import {
  parseAccountBackup,
  restoreBackupImages,
  type BackupImport,
} from "~/lib/account-backup-import";
import type { CvPdfExportSelection } from "~/lib/pdf-export-options";
import { m } from "~/paraglide/messages";
import { getLocale, isLocale, locales, type Locale } from "~/paraglide/runtime";
import { CvPreviewDialog } from "./dashboard-preview";
import { useDraftGuard, useDraftReset, useUnsavedWork } from "./editor-draft";

function request<T extends MutationParameters>(
  commit: ReturnType<typeof useMutation<T>>[0],
  variables: T["variables"],
): Promise<T["response"]> {
  return new Promise((resolve, reject) =>
    commit({
      variables,
      onCompleted: (response, errors) => (errors?.length ? reject(errors) : resolve(response)),
      onError: reject,
    }),
  );
}

function permissionLabel(scope: string) {
  switch (scope) {
    case "working-cv:read":
      return m.career_scope_read();
    case "working-cv:edit":
      return m.career_scope_edit();
    case "working-cv:publish":
      return m.career_scope_publish();
    case "working-cv:media-delete":
      return m.career_scope_media();
    case "working-cv:account-delete":
      return m.career_scope_account();
    default:
      return m.career_scope_unknown();
  }
}

const languageNames: Record<Locale, string> = {
  en: "English",
  ko: "한국어",
  ja: "日本語",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
};
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
const hasConflict = (error: unknown) => JSON.stringify(error)?.includes('"CONFLICT"') ?? false;

interface CareerWorkflowsProps {
  readonly viewerRef: CareerWorkflows_viewer$key;
  readonly revision: number;
  readonly username: string;
  readonly avatarUrl?: string;
  readonly publishedPayload?: string | null;
  readonly pdfSelection: CvPdfExportSelection;
  readonly onDocument: (document: { payload: string; revision: number }) => void;
  readonly onPdfSelection: (selection: CvPdfExportSelection) => void;
}

type Preview = { document: CvDocument } & (
  | { kind: "revision"; revision: number }
  | { kind: "version"; id: string; pdfOptions: string | null | undefined }
  | { kind: "backup"; backup: BackupImport; localImageUrls: Record<string, string> }
);

export function CareerWorkflows({
  viewerRef,
  revision,
  username,
  avatarUrl,
  publishedPayload,
  pdfSelection,
  onDocument,
  onPdfSelection,
}: CareerWorkflowsProps) {
  const data = useFragment(CareerFragment, viewerRef);
  const environment = useRelayEnvironment();
  const [restore] = useMutation<CareerWorkflowsRestoreMutation>(RestoreMutation);
  const [save] = useMutation<CareerWorkflowsSaveVariantMutation>(SaveMutation);
  const [apply] = useMutation<CareerWorkflowsApplyVariantMutation>(ApplyMutation);
  const [remove] = useMutation<CareerWorkflowsDeleteVariantMutation>(DeleteMutation);
  const [revoke] = useMutation<CareerWorkflowsRevokeConnectionMutation>(RevokeMutation);
  const [importBackup] = useMutation<CareerWorkflowsImportBackupMutation>(ImportMutation);
  const [name, setName] = useState("");
  const [locale, setLocale] = useState<Locale>(getLocale);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selection, setSelection] = useState("versions");
  const confirmLeave = useDraftGuard();
  const resetDrafts = useDraftReset();
  const titleId = useId();
  const fileId = useId();
  useUnsavedWork("saving:career", pending);

  useEffect(
    () => () => {
      if (preview?.kind === "backup")
        Object.values(preview.localImageUrls).forEach((url) => URL.revokeObjectURL(url));
    },
    [preview],
  );

  const run = async (operation: () => Promise<void>, failure = m.career_failed()) => {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);
    setNotice("");
    try {
      await operation();
      return true;
    } catch (cause) {
      setError(hasConflict(cause) ? m.dashboard_save_conflict() : failure);
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  const accept = (
    document: { readonly payload: string; readonly revision: number } | null | undefined,
  ) => {
    if (!document) throw new Error("Missing document");
    onDocument(document);
    resetDrafts();
    setNotice(m.career_restored());
  };

  const openRevision = (value: number) =>
    run(async () => {
      const result = await fetchQuery<CareerWorkflowsRevisionQuery>(
        environment,
        RevisionQuery,
        { revision: value },
        { fetchPolicy: "network-only" },
      ).toPromise();
      if (!result?.cvRevision) throw new Error("Missing revision");
      setPreview({
        kind: "revision",
        revision: value,
        document: parseCvDocument(JSON.parse(result.cvRevision.payload)),
      });
    });
  const openVersion = (id: string) =>
    run(async () => {
      const result = await fetchQuery<CareerWorkflowsVariantQuery>(
        environment,
        VariantQuery,
        { id },
        { fetchPolicy: "network-only" },
      ).toPromise();
      if (!result?.cvVariant?.payload) throw new Error("Missing saved version");
      setPreview({
        kind: "version",
        id,
        document: parseCvDocument(JSON.parse(result.cvVariant.payload)),
        pdfOptions: result.cvVariant.pdfOptions,
      });
    });
  const confirmPreview = async () => {
    if (!preview || !confirmLeave()) return false;
    const restoreDocument = async (
      operation: () => Promise<
        { readonly payload: string; readonly revision: number } | null | undefined
      >,
    ) => {
      try {
        accept(await operation());
      } catch (cause) {
        try {
          const current = await fetchQuery<CareerWorkflowsCurrentDocumentQuery>(
            environment,
            CurrentDocumentQuery,
            {},
            { fetchPolicy: "network-only" },
          ).toPromise();
          const saved = current?.viewer?.document;
          if (
            saved?.revision === revision + 1 &&
            JSON.stringify(parseCvDocument(JSON.parse(saved.payload))) ===
              JSON.stringify(parseCvDocument(preview.document))
          ) {
            accept(saved);
            return;
          }
        } catch {
          throw cause;
        }
        throw cause;
      }
    };
    return run(async () => {
      if (preview.kind === "revision") {
        await restoreDocument(async () => {
          const result = await request(restore, {
            revision: preview.revision,
            expectedRevision: revision,
          });
          return result.restoreCvRevision?.document;
        });
      } else if (preview.kind === "version") {
        const options = preview.pdfOptions
          ? cvPdfOptionsSchema.parse(JSON.parse(preview.pdfOptions))
          : null;
        await restoreDocument(async () => {
          const result = await request(apply, { id: preview.id, expectedRevision: revision });
          return result.applyCvVariant?.document;
        });
        if (options) onPdfSelection(options);
      } else {
        await restoreBackupImages(preview.backup, () =>
          restoreDocument(async () => {
            const result = await request(importBackup, {
              input: {
                payload: JSON.stringify(preview.document),
                version: 1,
                expectedRevision: revision,
              },
            });
            return result.restoreBackupDocument?.document;
          }),
        );
      }
    });
  };
  const saveVersion = () =>
    run(async () => {
      const result = await request(save, {
        name: name.trim(),
        locale,
        expectedRevision: revision,
        pdfOptions: JSON.stringify(pdfSelection),
      });
      if (!result.saveCvVariant) throw new Error("Missing saved version");
      setName("");
      setNotice(m.career_saved());
    });
  const readBackup = (file: File) =>
    run(async () => {
      const backup = await parseAccountBackup(file);
      const localImageUrls = Object.fromEntries(
        backup.images.map(({ id, blob }) => [id, URL.createObjectURL(blob)]),
      );
      setPreview({ kind: "backup", backup, document: backup.document, localImageUrls });
    }, m.career_backup_invalid());

  return (
    <section
      aria-labelledby={titleId}
      className="mt-dimension-8 border-t border-stroke-neutral pt-dimension-6"
    >
      <h2 className="mb-dimension-3 text-title-small font-semibold" id={titleId}>
        {m.career_title()}
      </h2>
      <ChipTab.Root
        value={selection}
        onValueChange={(value) => {
          if (!pending) setSelection(String(value));
        }}
      >
        <ChipTab.List aria-label={m.career_title()}>
          <ChipTab.Trigger value="versions" disabled={pending}>
            {m.career_versions()}
          </ChipTab.Trigger>
          <ChipTab.Trigger value="history" disabled={pending}>
            {m.career_history()}
          </ChipTab.Trigger>
          <ChipTab.Trigger value="connections" disabled={pending}>
            {m.career_connections()}
          </ChipTab.Trigger>
          <ChipTab.Trigger value="backup" disabled={pending}>
            {m.career_backup()}
          </ChipTab.Trigger>
        </ChipTab.List>
        {error ? (
          <Callout className="mt-dimension-3" role="alert" tone="critical">
            {error}
          </Callout>
        ) : null}
        <output className="mt-dimension-2 block text-body-small text-foreground-muted">
          {pending ? m.career_working() : notice}
        </output>
        <ChipTab.Panel value="versions" className="mt-dimension-3">
          <VStack gap="x3">
            <p className="text-body-small text-foreground-muted">
              {m.career_versions_description()}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (name.trim() && revision > 0 && data.savedVersions.length < 20)
                  void saveVersion();
              }}
            >
              <VStack gap="x3">
                <Field.Root>
                  <Field.Label>{m.career_version_name()}</Field.Label>
                  <TextField
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={80}
                    required
                    disabled={pending}
                    stretch
                  />
                </Field.Root>
                <Field.Root>
                  <Field.Label>{m.career_version_language()}</Field.Label>
                  <Select.Root
                    value={locale}
                    disabled={pending}
                    onValueChange={(value) => {
                      if (typeof value === "string" && isLocale(value)) setLocale(value);
                    }}
                  >
                    <Select.Trigger>
                      <Select.Value>{languageNames[locale]}</Select.Value>
                    </Select.Trigger>
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          <Select.List>
                            {locales.map((value) => (
                              <Select.Item key={value} value={value}>
                                {languageNames[value]}
                              </Select.Item>
                            ))}
                          </Select.List>
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </Field.Root>
                <Button
                  disabled={
                    pending || !name.trim() || revision === 0 || data.savedVersions.length >= 20
                  }
                  type="submit"
                >
                  {m.career_save_version()}
                </Button>
                {revision === 0 ? <p className="text-body-small">{m.career_save_first()}</p> : null}
                {data.savedVersions.length >= 20 ? (
                  <p className="text-body-small">{m.career_versions_limit()}</p>
                ) : null}
              </VStack>
            </form>
            {data.savedVersions.length === 0 ? (
              <p>{m.career_versions_empty()}</p>
            ) : (
              <ul className="divide-y divide-stroke-neutral">
                {data.savedVersions.map((version) => (
                  <li className="py-dimension-3" key={version.id}>
                    <p className="font-semibold">{version.name}</p>
                    <p className="text-body-small text-foreground-muted">
                      {isLocale(version.locale) ? languageNames[version.locale] : version.locale} ·{" "}
                      {dateLabel(version.updatedAt)}
                    </p>
                    <HStack className="mt-dimension-2 flex-wrap" gap="x2">
                      <Button
                        disabled={pending}
                        onClick={() => void openVersion(version.id)}
                        type="button"
                        variant="outline"
                      >
                        {m.career_preview_apply()}
                      </Button>
                      <Button
                        disabled={pending}
                        onClick={() => {
                          if (window.confirm(m.career_delete_confirm({ name: version.name })))
                            void run(async () => {
                              const result = await request(remove, { id: version.id });
                              if (!result.deleteCvVariant) throw new Error("Delete failed");
                              setNotice(m.career_deleted());
                            });
                        }}
                        type="button"
                        variant="ghost"
                      >
                        {m.career_delete()}
                      </Button>
                    </HStack>
                  </li>
                ))}
              </ul>
            )}
          </VStack>
        </ChipTab.Panel>
        <ChipTab.Panel value="history" className="mt-dimension-3">
          <p className="mb-dimension-3 text-body-small text-foreground-muted">
            {m.career_history_description()}
          </p>
          {data.history.length === 0 ? (
            <p>{m.career_history_empty()}</p>
          ) : (
            <ul className="divide-y divide-stroke-neutral">
              {data.history.map((entry) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-dimension-2 py-dimension-3"
                  key={entry.revision}
                >
                  <div>
                    <p className="font-semibold">
                      {m.career_revision({ revision: entry.revision })}
                      {entry.revision === revision ? ` · ${m.career_current()}` : ""}
                    </p>
                    <p className="text-body-small text-foreground-muted">
                      {dateLabel(entry.createdAt)}
                    </p>
                  </div>
                  <Button
                    disabled={pending || entry.revision === revision}
                    onClick={() => void openRevision(entry.revision)}
                    type="button"
                    variant="outline"
                  >
                    {m.career_preview_restore()}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </ChipTab.Panel>
        <ChipTab.Panel value="connections" className="mt-dimension-3">
          <p className="mb-dimension-3 text-body-small text-foreground-muted">
            {m.career_connections_description()}
          </p>
          {data.connections.length === 0 ? (
            <p>{m.career_connections_empty()}</p>
          ) : (
            <ul className="divide-y divide-stroke-neutral">
              {data.connections.map((connection) => (
                <li className="py-dimension-3" key={connection.id}>
                  <h3 className="font-semibold">{connection.clientName}</h3>
                  <p className="text-body-small text-foreground-muted">
                    {m.career_connected({ date: dateLabel(connection.createdAt) })}
                  </p>
                  {connection.lastUsedAt ? (
                    <p className="text-body-small text-foreground-muted">
                      {m.career_last_used({ date: dateLabel(connection.lastUsedAt) })}
                    </p>
                  ) : null}
                  {connection.expiresAt ? (
                    <p className="text-body-small text-foreground-muted">
                      {m.career_expires({ date: dateLabel(connection.expiresAt) })}
                    </p>
                  ) : null}
                  <ul
                    aria-label={m.career_permissions()}
                    className="my-dimension-2 list-disc pl-dimension-5 text-body-small"
                  >
                    {connection.scopes.map((scope) => (
                      <li key={scope}>{permissionLabel(scope)}</li>
                    ))}
                  </ul>
                  <Button
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(m.career_revoke_confirm({ name: connection.clientName })))
                        void run(async () => {
                          const result = await request(revoke, { id: connection.id });
                          if (!result.revokeOAuthConnection) throw new Error("Revoke failed");
                          setNotice(m.career_revoked());
                        });
                    }}
                    type="button"
                    variant="outline"
                  >
                    {m.career_revoke()}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </ChipTab.Panel>
        <ChipTab.Panel value="backup" className="mt-dimension-3">
          <VStack gap="x3">
            <p className="text-body-small text-foreground-muted">{m.career_backup_description()}</p>
            <Callout tone="neutral">{m.career_backup_scope()}</Callout>
            <label className="text-label font-semibold" htmlFor={fileId}>
              {m.career_backup_choose()}
            </label>
            <input
              accept="application/json,.json"
              disabled={pending}
              id={fileId}
              type="file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void readBackup(file);
              }}
            />
          </VStack>
        </ChipTab.Panel>
      </ChipTab.Root>
      {preview ? (
        <CvPreviewDialog
          document={preview.document}
          avatarUrl={avatarUrl}
          username={username}
          publishedPayload={publishedPayload}
          localImageUrls={preview.kind === "backup" ? preview.localImageUrls : undefined}
          open
          onOpenChange={(open) => {
            if (!open && !busy.current) setPreview(null);
          }}
          onConfirm={confirmPreview}
          confirmLabel={m.career_restore_private()}
          error={error}
          failureLabel={m.career_failed()}
        />
      ) : null}
    </section>
  );
}
