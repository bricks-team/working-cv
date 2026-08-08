import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useMutation } from "react-relay";
import PublishMutation from "~/__generated__/useEncryptedCvMutationsPublishMutation.graphql";
import SaveMutation from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import UnpublishMutation from "~/__generated__/useEncryptedCvMutationsUnpublishMutation.graphql";
import type { useEncryptedCvMutationsPublishMutation } from "~/__generated__/useEncryptedCvMutationsPublishMutation.graphql";
import type { useEncryptedCvMutationsSaveMutation } from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import type { useEncryptedCvMutationsUnpublishMutation } from "~/__generated__/useEncryptedCvMutationsUnpublishMutation.graphql";
import type { PositionData, ProfileData, ProjectData } from "~/lib/types";
import {
  addPositionToDocument,
  addProjectToDocument,
  deletePositionFromDocument,
  deleteProjectFromDocument,
  reorderCvDocument,
  serializePublicCv,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
} from "~/lib/crypto/cv-document-store";
import {
  encryptDocument,
  type CvDocument,
  type EncryptedDocumentEnvelope,
} from "~/lib/crypto/cv-document";
import { m } from "~/paraglide/messages";

type ProfilePayload = Omit<ProfileData, "positionOrder" | "projectOrder">;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;

type StoredEnvelope = EncryptedDocumentEnvelope;

interface EncryptedCvMutationCallbacks {
  onAddPositionSuccess?: () => void;
  onAddProjectSuccess?: () => void;
  onDeletePositionSuccess?: () => void;
  onDeleteProjectSuccess?: () => void;
  onSaveProfileSuccess?: () => void;
  onUpdatePositionSuccess?: (id: string) => void;
  onUpdateProjectSuccess?: (id: string) => void;
  onPublishSuccess?: () => void;
  onUnpublishSuccess?: () => void;
}

interface UseEncryptedCvMutationsOptions {
  callbacks?: EncryptedCvMutationCallbacks;
  document: CvDocument;
  documentKey: CryptoKey;
  ownerId: string;
  published: boolean;
  setDocument: Dispatch<SetStateAction<CvDocument>>;
}

const saveInput = (envelope: StoredEnvelope) => ({
  algorithm: envelope.algorithm,
  ciphertext: envelope.ciphertext,
  nonce: envelope.nonce,
  schemaVersion: envelope.schemaVersion,
  version: envelope.version,
});

export function useEncryptedCvMutations({
  callbacks = {},
  document,
  documentKey,
  ownerId,
  published,
  setDocument,
}: UseEncryptedCvMutationsOptions) {
  const [commitSave] = useMutation<useEncryptedCvMutationsSaveMutation>(SaveMutation);
  const [commitPublish] = useMutation<useEncryptedCvMutationsPublishMutation>(PublishMutation);
  const [commitUnpublish] =
    useMutation<useEncryptedCvMutationsUnpublishMutation>(UnpublishMutation);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    type: "position" | "project";
  } | null>(null);

  const publishDocument = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void) =>
      new Promise<boolean>((resolve) => {
        commitPublish({
          variables: { input: { payload: serializePublicCv(nextDocument), version: 1 } },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              setFetchError(m.dashboard_errors_publish_failed());
              resolve(false);
              return;
            }
            setFetchError(null);
            onSuccess?.();
            resolve(true);
          },
          onError: () => {
            setFetchError(m.dashboard_errors_publish_failed());
            resolve(false);
          },
        });
      }),
    [commitPublish],
  );

  const persist = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void) =>
      new Promise<boolean>((resolve) => {
        void encryptDocument(nextDocument, documentKey, ownerId)
          .then((encrypted) => {
            const nextEnvelope: StoredEnvelope = encrypted;
            commitSave({
              variables: { input: saveInput(nextEnvelope) },
              onCompleted: (_, errors) => {
                if (errors?.length) {
                  setFetchError(m.dashboard_errors_save_failed());
                  resolve(false);
                } else {
                  setDocument(nextDocument);
                  void (published ? publishDocument(nextDocument) : Promise.resolve(true)).then(
                    (snapshotSaved) => {
                      if (!snapshotSaved) {
                        resolve(false);
                        return;
                      }
                      setFetchError(null);
                      onSuccess?.();
                      resolve(true);
                    },
                  );
                }
              },
              onError: () => {
                setFetchError(m.dashboard_errors_save_failed());
                resolve(false);
              },
            });
          })
          .catch(() => {
            setFetchError(m.dashboard_errors_save_failed());
            resolve(false);
          });
      }),
    [commitSave, documentKey, ownerId, publishDocument, published, setDocument],
  );

  const saveProfile = useCallback(
    (data: ProfilePayload) =>
      persist(
        updateProfileInDocument(document, {
          bio: data.bio ?? null,
          displayName: data.displayName ?? null,
          headline: data.headline ?? null,
          links: data.links ?? [],
          location: data.location ?? null,
          skills: data.skills ?? [],
          website: data.website ?? null,
        }),
        callbacks.onSaveProfileSuccess,
      ),
    [callbacks.onSaveProfileSuccess, document, persist],
  );

  const addPosition = useCallback(
    (data: PositionPayload) =>
      persist(
        addPositionToDocument(document, {
          company: data.company,
          endDate: data.endDate ?? null,
          highlights: data.highlights ?? [],
          id: crypto.randomUUID(),
          location: data.location ?? null,
          role: data.role,
          startDate: data.startDate,
          summary: data.summary ?? null,
        }),
        callbacks.onAddPositionSuccess,
      ),
    [callbacks.onAddPositionSuccess, document, persist],
  );

  const updatePosition = useCallback(
    ({ id, data }: { id: string; data: PositionPayload }) =>
      persist(
        updatePositionInDocument(document, id, {
          company: data.company,
          endDate: data.endDate ?? null,
          highlights: data.highlights ?? [],
          location: data.location ?? null,
          role: data.role,
          startDate: data.startDate,
          summary: data.summary ?? null,
        }),
        () => callbacks.onUpdatePositionSuccess?.(id),
      ),
    [callbacks, document, persist],
  );

  const addProject = useCallback(
    (data: ProjectPayload) =>
      persist(
        addProjectToDocument(document, {
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          id: crypto.randomUUID(),
          kind: data.kind ?? null,
          period: data.period ?? null,
          startDate: data.startDate ?? null,
          tags: data.tags ?? [],
          title: data.title,
          url: data.url ?? null,
        }),
        callbacks.onAddProjectSuccess,
      ),
    [callbacks.onAddProjectSuccess, document, persist],
  );

  const updateProject = useCallback(
    ({ id, data }: { id: string; data: ProjectPayload }) =>
      persist(
        updateProjectInDocument(document, id, {
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          kind: data.kind ?? null,
          period: data.period ?? null,
          startDate: data.startDate ?? null,
          tags: data.tags ?? [],
          title: data.title,
          url: data.url ?? null,
        }),
        () => callbacks.onUpdateProjectSuccess?.(id),
      ),
    [callbacks, document, persist],
  );

  const reorder = useCallback(
    (_cvId: string, positionOrder: string[], projectOrder: string[]) =>
      void persist(reorderCvDocument(document, positionOrder, projectOrder)),
    [document, persist],
  );

  const publish = useCallback(
    () => publishDocument(document, callbacks.onPublishSuccess),
    [callbacks.onPublishSuccess, document, publishDocument],
  );

  const unpublish = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        commitUnpublish({
          variables: {},
          onCompleted: (_, errors) => {
            if (errors?.length) {
              setFetchError(m.dashboard_errors_unpublish_failed());
              resolve(false);
            } else {
              setFetchError(null);
              callbacks.onUnpublishSuccess?.();
              resolve(true);
            }
          },
          onError: () => {
            setFetchError(m.dashboard_errors_unpublish_failed());
            resolve(false);
          },
        });
      }),
    [callbacks, commitUnpublish],
  );

  const requestDeletePosition = useCallback((id: string) => {
    setPendingDelete({ id, type: "position" });
  }, []);

  const requestDeleteProject = useCallback((id: string) => {
    setPendingDelete({ id, type: "project" });
  }, []);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) {
      return;
    }
    const { id, type } = pendingDelete;
    setPendingDelete(null);
    if (type === "position") {
      void persist(deletePositionFromDocument(document, id), callbacks.onDeletePositionSuccess);
    } else {
      void persist(deleteProjectFromDocument(document, id), callbacks.onDeleteProjectSuccess);
    }
  }, [callbacks, document, pendingDelete, persist]);

  return {
    addPosition,
    addProject,
    cancelDelete,
    confirmDelete,
    fetchError,
    pendingDelete,
    publish,
    reorder,
    requestDeletePosition,
    requestDeleteProject,
    saveProfile,
    unpublish,
    updatePosition,
    updateProject,
  };
}
